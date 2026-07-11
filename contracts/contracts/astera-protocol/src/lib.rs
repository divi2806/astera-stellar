#![no_std]

//! astera testnet protocol.
//!
//! This contract keeps synthetic RWA positions inside an isolated Soroban
//! vault. It is intentionally a testnet implementation: prices are submitted
//! by an allow-listed Pyth relay, and synthetic positions are non-transferable
//! vault claims until the token and oracle layers have received a full audit.

use soroban_sdk::{
    contract, contracterror, contractimpl, contracttype, token, Address, Env, IntoVal, Symbol, Vec,
};

const BPS: i128 = 10_000;
const TOKEN_SCALE: i128 = 10_000_000;
const SYNTH_SCALE: i128 = 100_000_000;
const LIQUIDATION_HF_BPS: i128 = 11_000;
const LIQUIDATION_BONUS_BPS: i128 = 10_800;
const MAX_SKEW_BUFFER_BPS: i128 = 800;
const MAX_ORACLE_FUTURE_SECONDS: u64 = 60;

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq)]
#[repr(u32)]
pub enum ProtocolError {
    NotInitialized = 1,
    InvalidConfig = 2,
    CollateralNotSupported = 3,
    MarketNotSupported = 4,
    PriceMissing = 5,
    PriceStale = 6,
    PriceConfidenceTooWide = 7,
    InvalidAmount = 8,
    InitialMarginInsufficient = 9,
    BorrowCapacityExceeded = 10,
    HealthFactorTooLow = 11,
    InsufficientLiquidity = 12,
    InsufficientBalance = 13,
    PositionNotLiquidatable = 14,
    SessionNotFound = 15,
    SessionInactive = 16,
    SessionExpired = 17,
    SessionLimitExceeded = 18,
    PriceTimestampInFuture = 19,
    PriceTimestampNotMonotonic = 20,
    AgentCreditOvercommitted = 21,
    InvalidRiskLevel = 22,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct CollateralConfig {
    pub symbol: Symbol,
    pub haircut_bps: u32,
    pub max_confidence_bps: u32,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct MarketConfig {
    pub initial_margin_bps: u32,
    pub borrow_ltv_bps: u32,
    pub max_confidence_bps: u32,
    pub debt_ceiling_e8: i128,
    pub open_interest_e8: i128,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct PricePoint {
    pub price_e8: i128,
    pub confidence_e8: i128,
    pub published_at: u64,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct AccountRisk {
    pub cash_collateral_e8: i128,
    pub synthetic_value_e8: i128,
    pub initial_margin_required_e8: i128,
    pub borrow_capacity_e8: i128,
    pub debt_e8: i128,
    pub available_borrow_e8: i128,
    pub health_factor_bps: i128,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct AgentSession {
    pub owner: Address,
    pub agent: Address,
    pub limit_e8: i128,
    pub used_e8: i128,
    pub risk_level: u32,
    pub expires_at: u64,
    pub active: bool,
}

#[contracttype]
#[derive(Clone)]
enum DataKey {
    Admin,
    Oracle,
    MaxPriceAge,
    Collateral(Address),
    CollateralPrice(Address),
    Market(Symbol),
    MarketPrice(Symbol),
    CollateralList,
    MarketList,
    UserCollaterals(Address),
    UserMarkets(Address),
    UserDebts(Address),
    Deposit(Address, Address),
    Position(Address, Symbol),
    Debt(Address, Address),
    Liquidity(Address),
    SessionCount(Address),
    ReservedAgentCredit(Address),
    Session(Address, u32),
}

#[contract]
pub struct AsteraProtocol;

#[contractimpl]
impl AsteraProtocol {
    /// The relay is separated from the admin so it can be rotated without
    /// granting market-configuration authority to the oracle process.
    pub fn __constructor(env: Env, admin: Address, oracle: Address, max_price_age: u64) {
        if max_price_age == 0 {
            env.panic_with_error(ProtocolError::InvalidConfig);
        }
        env.storage().instance().set(&DataKey::Admin, &admin);
        env.storage().instance().set(&DataKey::Oracle, &oracle);
        env.storage()
            .instance()
            .set(&DataKey::MaxPriceAge, &max_price_age);
    }

    pub fn admin(env: Env) -> Result<Address, ProtocolError> {
        get_instance(&env, &DataKey::Admin)
    }

    pub fn oracle(env: Env) -> Result<Address, ProtocolError> {
        get_instance(&env, &DataKey::Oracle)
    }

    pub fn set_oracle(env: Env, oracle: Address) -> Result<(), ProtocolError> {
        require_admin(&env)?;
        env.storage().instance().set(&DataKey::Oracle, &oracle);
        Ok(())
    }

    pub fn set_max_price_age(env: Env, max_price_age: u64) -> Result<(), ProtocolError> {
        require_admin(&env)?;
        if max_price_age == 0 {
            return Err(ProtocolError::InvalidConfig);
        }
        env.storage()
            .instance()
            .set(&DataKey::MaxPriceAge, &max_price_age);
        Ok(())
    }

    /// Configure an XLM, USDC, or test stablecoin SAC as collateral and as a
    /// potential borrowed asset. Amounts use the native Stellar 7 decimals.
    pub fn set_collateral(
        env: Env,
        token: Address,
        symbol: Symbol,
        haircut_bps: u32,
        max_confidence_bps: u32,
    ) -> Result<(), ProtocolError> {
        require_admin(&env)?;
        if haircut_bps == 0 || haircut_bps > BPS as u32 || max_confidence_bps == 0 {
            return Err(ProtocolError::InvalidConfig);
        }
        let key = DataKey::Collateral(token.clone());
        let was_missing = !env.storage().persistent().has(&key);
        env.storage().persistent().set(
            &key,
            &CollateralConfig {
                symbol,
                haircut_bps,
                max_confidence_bps,
            },
        );
        if was_missing {
            add_address_to_list(&env, &DataKey::CollateralList, &token);
        }
        Ok(())
    }

    /// Configure a synthetic market. `initial_margin_bps` is the base margin;
    /// a bounded skew buffer is added as open interest approaches its ceiling.
    pub fn set_market(
        env: Env,
        asset: Symbol,
        initial_margin_bps: u32,
        borrow_ltv_bps: u32,
        max_confidence_bps: u32,
        debt_ceiling_e8: i128,
    ) -> Result<(), ProtocolError> {
        require_admin(&env)?;
        if initial_margin_bps < BPS as u32
            || borrow_ltv_bps == 0
            || borrow_ltv_bps > BPS as u32
            || max_confidence_bps == 0
            || debt_ceiling_e8 <= 0
        {
            return Err(ProtocolError::InvalidConfig);
        }
        let key = DataKey::Market(asset.clone());
        let was_missing = !env.storage().persistent().has(&key);
        let existing = env
            .storage()
            .persistent()
            .get::<_, MarketConfig>(&key)
            .unwrap_or(MarketConfig {
                initial_margin_bps,
                borrow_ltv_bps,
                max_confidence_bps,
                debt_ceiling_e8,
                open_interest_e8: 0,
            });
        env.storage().persistent().set(
            &key,
            &MarketConfig {
                initial_margin_bps,
                borrow_ltv_bps,
                max_confidence_bps,
                debt_ceiling_e8,
                open_interest_e8: existing.open_interest_e8,
            },
        );
        if was_missing {
            add_symbol_to_list(&env, &DataKey::MarketList, &asset);
        }
        Ok(())
    }

    /// Called by the allow-listed Pyth relay after validating Hermes data.
    pub fn update_collateral_price(
        env: Env,
        token: Address,
        price_e8: i128,
        confidence_e8: i128,
        published_at: u64,
    ) -> Result<(), ProtocolError> {
        require_oracle(&env)?;
        let collateral = collateral_config(&env, &token)?;
        let price = PricePoint {
            price_e8,
            confidence_e8,
            published_at,
        };
        validate_price(&price, collateral.max_confidence_bps)?;
        let key = DataKey::CollateralPrice(token.clone());
        validate_oracle_update(
            &env,
            &price,
            env.storage().persistent().get::<_, PricePoint>(&key),
        )?;
        env.storage().persistent().set(
            &key,
            &price,
        );
        Ok(())
    }

    /// Called by the allow-listed Pyth relay after validating Hermes data.
    pub fn update_market_price(
        env: Env,
        asset: Symbol,
        price_e8: i128,
        confidence_e8: i128,
        published_at: u64,
    ) -> Result<(), ProtocolError> {
        require_oracle(&env)?;
        let market = market_config(&env, &asset)?;
        let price = PricePoint {
            price_e8,
            confidence_e8,
            published_at,
        };
        validate_price(&price, market.max_confidence_bps)?;
        let key = DataKey::MarketPrice(asset.clone());
        validate_oracle_update(
            &env,
            &price,
            env.storage().persistent().get::<_, PricePoint>(&key),
        )?;
        env.storage().persistent().set(
            &key,
            &price,
        );
        Ok(())
    }

    /// Pool liquidity is supplied separately from collateral, so borrower
    /// withdrawals cannot consume collateral that backs synthetic positions.
    pub fn supply_liquidity(
        env: Env,
        provider: Address,
        token: Address,
        amount: i128,
    ) -> Result<(), ProtocolError> {
        assert_positive(amount)?;
        collateral_config(&env, &token)?;
        provider.require_auth_for_args((token.clone(), amount).into_val(&env));
        transfer_to_vault(&env, &token, &provider, amount);
        let key = DataKey::Liquidity(token);
        let current = env.storage().persistent().get::<_, i128>(&key).unwrap_or(0);
        env.storage().persistent().set(&key, &(current + amount));
        Ok(())
    }

    pub fn deposit(
        env: Env,
        user: Address,
        token: Address,
        amount: i128,
    ) -> Result<(), ProtocolError> {
        assert_positive(amount)?;
        collateral_config(&env, &token)?;
        fresh_collateral_price(&env, &token)?;
        user.require_auth_for_args((token.clone(), amount).into_val(&env));
        transfer_to_vault(&env, &token, &user, amount);
        let key = DataKey::Deposit(user.clone(), token.clone());
        let current = env.storage().persistent().get::<_, i128>(&key).unwrap_or(0);
        env.storage().persistent().set(&key, &(current + amount));
        add_address_to_list(&env, &DataKey::UserCollaterals(user), &token);
        Ok(())
    }

    pub fn withdraw(
        env: Env,
        user: Address,
        token: Address,
        amount: i128,
    ) -> Result<(), ProtocolError> {
        assert_positive(amount)?;
        let collateral = collateral_config(&env, &token)?;
        let price = fresh_collateral_price(&env, &token)?;
        user.require_auth_for_args((token.clone(), amount).into_val(&env));
        let key = DataKey::Deposit(user.clone(), token.clone());
        let balance = env.storage().persistent().get::<_, i128>(&key).unwrap_or(0);
        if balance < amount {
            return Err(ProtocolError::InsufficientBalance);
        }
        let risk = risk_for(&env, &user)?;
        let value_removed = token_value_e8(amount, price.price_e8);
        let cash_after =
            risk.cash_collateral_e8 - value_removed * collateral.haircut_bps as i128 / BPS;
        ensure_account_safe(
            cash_after,
            risk.initial_margin_required_e8,
            risk.borrow_capacity_e8,
            risk.debt_e8,
        )?;
        env.storage().persistent().set(&key, &(balance - amount));
        transfer_from_vault(&env, &token, &user, amount);
        Ok(())
    }

    /// Mint an oracle-priced synthetic RWA position. Quantity has 8 decimals,
    /// matching the price scale used by the protocol.
    pub fn mint(
        env: Env,
        user: Address,
        asset: Symbol,
        quantity_e8: i128,
    ) -> Result<(), ProtocolError> {
        assert_positive(quantity_e8)?;
        user.require_auth_for_args((asset.clone(), quantity_e8).into_val(&env));
        let mut market = market_config(&env, &asset)?;
        let price = fresh_market_price(&env, &asset)?;
        let current_position = position_of(&env, &user, &asset);
        let minted_value = synthetic_value_e8(quantity_e8, price.price_e8);
        if market.open_interest_e8 + minted_value > market.debt_ceiling_e8 {
            return Err(ProtocolError::BorrowCapacityExceeded);
        }
        let risk = risk_for(&env, &user)?;
        let current_value = synthetic_value_e8(current_position, price.price_e8);
        let current_margin = dynamic_margin_bps(&market);
        market.open_interest_e8 += minted_value;
        let next_value = current_value + minted_value;
        let next_margin = dynamic_margin_bps(&market);
        let next_required = risk.initial_margin_required_e8 - current_value * current_margin / BPS
            + next_value * next_margin / BPS;
        if risk.cash_collateral_e8 < next_required {
            return Err(ProtocolError::InitialMarginInsufficient);
        }
        env.storage().persistent().set(
            &DataKey::Position(user.clone(), asset.clone()),
            &(current_position + quantity_e8),
        );
        env.storage()
            .persistent()
            .set(&DataKey::Market(asset.clone()), &market);
        add_symbol_to_list(&env, &DataKey::UserMarkets(user), &asset);
        Ok(())
    }

    pub fn burn(
        env: Env,
        user: Address,
        asset: Symbol,
        quantity_e8: i128,
    ) -> Result<(), ProtocolError> {
        assert_positive(quantity_e8)?;
        user.require_auth_for_args((asset.clone(), quantity_e8).into_val(&env));
        let mut market = market_config(&env, &asset)?;
        let price = fresh_market_price(&env, &asset)?;
        let current_position = position_of(&env, &user, &asset);
        if current_position < quantity_e8 {
            return Err(ProtocolError::InsufficientBalance);
        }
        let risk = risk_for(&env, &user)?;
        let current_value = synthetic_value_e8(current_position, price.price_e8);
        let burn_value = synthetic_value_e8(quantity_e8, price.price_e8);
        let current_margin = dynamic_margin_bps(&market);
        market.open_interest_e8 -= burn_value;
        let next_value = current_value - burn_value;
        let next_margin = dynamic_margin_bps(&market);
        let next_required = risk.initial_margin_required_e8 - current_value * current_margin / BPS
            + next_value * next_margin / BPS;
        let next_capacity = risk.borrow_capacity_e8
            - current_value * market.borrow_ltv_bps as i128 / BPS
            + next_value * market.borrow_ltv_bps as i128 / BPS;
        ensure_account_safe(
            risk.cash_collateral_e8,
            next_required,
            next_capacity,
            risk.debt_e8,
        )?;
        env.storage().persistent().set(
            &DataKey::Position(user, asset.clone()),
            &(current_position - quantity_e8),
        );
        env.storage()
            .persistent()
            .set(&DataKey::Market(asset), &market);
        Ok(())
    }

    pub fn borrow(
        env: Env,
        user: Address,
        token: Address,
        amount: i128,
    ) -> Result<(), ProtocolError> {
        assert_positive(amount)?;
        user.require_auth_for_args((token.clone(), amount).into_val(&env));
        collateral_config(&env, &token)?;
        let price = fresh_collateral_price(&env, &token)?;
        let liquidity = env
            .storage()
            .persistent()
            .get::<_, i128>(&DataKey::Liquidity(token.clone()))
            .unwrap_or(0);
        if liquidity < amount {
            return Err(ProtocolError::InsufficientLiquidity);
        }
        let risk = risk_for(&env, &user)?;
        let new_debt = risk.debt_e8 + token_value_e8(amount, price.price_e8);
        if new_debt > risk.borrow_capacity_e8 {
            return Err(ProtocolError::BorrowCapacityExceeded);
        }
        ensure_account_safe(
            risk.cash_collateral_e8,
            risk.initial_margin_required_e8,
            risk.borrow_capacity_e8,
            new_debt,
        )?;
        let debt_key = DataKey::Debt(user.clone(), token.clone());
        let debt = env
            .storage()
            .persistent()
            .get::<_, i128>(&debt_key)
            .unwrap_or(0);
        env.storage().persistent().set(&debt_key, &(debt + amount));
        env.storage()
            .persistent()
            .set(&DataKey::Liquidity(token.clone()), &(liquidity - amount));
        add_address_to_list(&env, &DataKey::UserDebts(user.clone()), &token);
        transfer_from_vault(&env, &token, &user, amount);
        Ok(())
    }

    pub fn repay(
        env: Env,
        user: Address,
        token: Address,
        amount: i128,
    ) -> Result<(), ProtocolError> {
        assert_positive(amount)?;
        collateral_config(&env, &token)?;
        user.require_auth_for_args((token.clone(), amount).into_val(&env));
        let debt_key = DataKey::Debt(user.clone(), token.clone());
        let debt = env
            .storage()
            .persistent()
            .get::<_, i128>(&debt_key)
            .unwrap_or(0);
        if debt < amount {
            return Err(ProtocolError::InsufficientBalance);
        }
        transfer_to_vault(&env, &token, &user, amount);
        let liquidity_key = DataKey::Liquidity(token.clone());
        let liquidity = env
            .storage()
            .persistent()
            .get::<_, i128>(&liquidity_key)
            .unwrap_or(0);
        env.storage().persistent().set(&debt_key, &(debt - amount));
        env.storage()
            .persistent()
            .set(&liquidity_key, &(liquidity + amount));
        Ok(())
    }

    /// A liquidation repays a borrower's debt in exchange for a discounted
    /// transfer of their vaulted synthetic exposure. It can only execute below
    /// the liquidation health factor.
    pub fn liquidate(
        env: Env,
        liquidator: Address,
        borrower: Address,
        debt_token: Address,
        repay_amount: i128,
        seize_market: Symbol,
    ) -> Result<i128, ProtocolError> {
        assert_positive(repay_amount)?;
        liquidator.require_auth_for_args(
            (
                borrower.clone(),
                debt_token.clone(),
                repay_amount,
                seize_market.clone(),
            )
                .into_val(&env),
        );
        let borrower_risk = risk_for(&env, &borrower)?;
        if borrower_risk.health_factor_bps >= LIQUIDATION_HF_BPS {
            return Err(ProtocolError::PositionNotLiquidatable);
        }
        let debt_key = DataKey::Debt(borrower.clone(), debt_token.clone());
        let debt = env
            .storage()
            .persistent()
            .get::<_, i128>(&debt_key)
            .unwrap_or(0);
        if debt < repay_amount {
            return Err(ProtocolError::InsufficientBalance);
        }
        let debt_price = fresh_collateral_price(&env, &debt_token)?;
        let market_price = fresh_market_price(&env, &seize_market)?;
        let seize_value =
            token_value_e8(repay_amount, debt_price.price_e8) * LIQUIDATION_BONUS_BPS / BPS;
        let seize_quantity = seize_value * SYNTH_SCALE / market_price.price_e8;
        let borrower_position = position_of(&env, &borrower, &seize_market);
        if borrower_position < seize_quantity || seize_quantity == 0 {
            return Err(ProtocolError::InsufficientBalance);
        }
        transfer_to_vault(&env, &debt_token, &liquidator, repay_amount);
        let liquidator_position = position_of(&env, &liquidator, &seize_market);
        env.storage().persistent().set(
            &DataKey::Position(borrower, seize_market.clone()),
            &(borrower_position - seize_quantity),
        );
        env.storage().persistent().set(
            &DataKey::Position(liquidator.clone(), seize_market.clone()),
            &(liquidator_position + seize_quantity),
        );
        env.storage()
            .persistent()
            .set(&debt_key, &(debt - repay_amount));
        let liquidity_key = DataKey::Liquidity(debt_token);
        let liquidity = env
            .storage()
            .persistent()
            .get::<_, i128>(&liquidity_key)
            .unwrap_or(0);
        env.storage()
            .persistent()
            .set(&liquidity_key, &(liquidity + repay_amount));
        add_symbol_to_list(&env, &DataKey::UserMarkets(liquidator), &seize_market);
        Ok(seize_quantity)
    }

    pub fn account_risk(env: Env, user: Address) -> Result<AccountRisk, ProtocolError> {
        risk_for(&env, &user)
    }

    pub fn position(env: Env, user: Address, asset: Symbol) -> i128 {
        position_of(&env, &user, &asset)
    }

    pub fn collateral_balance(env: Env, user: Address, token: Address) -> i128 {
        env.storage()
            .persistent()
            .get::<_, i128>(&DataKey::Deposit(user, token))
            .unwrap_or(0)
    }

    pub fn debt_balance(env: Env, user: Address, token: Address) -> i128 {
        env.storage()
            .persistent()
            .get::<_, i128>(&DataKey::Debt(user, token))
            .unwrap_or(0)
    }

    pub fn market(env: Env, asset: Symbol) -> Result<MarketConfig, ProtocolError> {
        market_config(&env, &asset)
    }

    pub fn market_price(env: Env, asset: Symbol) -> Result<PricePoint, ProtocolError> {
        fresh_market_price(&env, &asset)
    }

    pub fn collateral_price(env: Env, token: Address) -> Result<PricePoint, ProtocolError> {
        fresh_collateral_price(&env, &token)
    }

    pub fn supported_markets(env: Env) -> Vec<Symbol> {
        env.storage()
            .persistent()
            .get::<_, Vec<Symbol>>(&DataKey::MarketList)
            .unwrap_or(Vec::new(&env))
    }

    pub fn supported_collateral(env: Env) -> Vec<Address> {
        env.storage()
            .persistent()
            .get::<_, Vec<Address>>(&DataKey::CollateralList)
            .unwrap_or(Vec::new(&env))
    }

    pub fn create_agent_session(
        env: Env,
        owner: Address,
        agent: Address,
        limit_e8: i128,
        risk_level: u32,
        expires_at: u64,
    ) -> Result<u32, ProtocolError> {
        assert_positive(limit_e8)?;
        owner.require_auth_for_args(
            (agent.clone(), limit_e8, risk_level, expires_at).into_val(&env),
        );
        if risk_level == 0 || risk_level > 3 {
            return Err(ProtocolError::InvalidRiskLevel);
        }
        if expires_at <= env.ledger().timestamp() {
            return Err(ProtocolError::InvalidConfig);
        }
        let risk = risk_for(&env, &owner)?;
        let reserved_key = DataKey::ReservedAgentCredit(owner.clone());
        let reserved = env
            .storage()
            .persistent()
            .get::<_, i128>(&reserved_key)
            .unwrap_or(0);
        if reserved + limit_e8 > risk.available_borrow_e8 {
            return Err(ProtocolError::AgentCreditOvercommitted);
        }
        let count = env
            .storage()
            .persistent()
            .get::<_, u32>(&DataKey::SessionCount(owner.clone()))
            .unwrap_or(0)
            + 1;
        let session = AgentSession {
            owner: owner.clone(),
            agent,
            limit_e8,
            used_e8: 0,
            risk_level,
            expires_at,
            active: true,
        };
        env.storage()
            .persistent()
            .set(&DataKey::Session(owner.clone(), count), &session);
        env.storage()
            .persistent()
            .set(&reserved_key, &(reserved + limit_e8));
        env.storage()
            .persistent()
            .set(&DataKey::SessionCount(owner), &count);
        Ok(count)
    }

    /// An x402 facilitator can call this after it has verified the requested
    /// service against the session's off-chain intent policy.
    pub fn consume_agent_credit(
        env: Env,
        owner: Address,
        session_id: u32,
        agent: Address,
        amount_e8: i128,
    ) -> Result<(), ProtocolError> {
        assert_positive(amount_e8)?;
        agent.require_auth_for_args((owner.clone(), session_id, amount_e8).into_val(&env));
        let key = DataKey::Session(owner.clone(), session_id);
        let mut session = env
            .storage()
            .persistent()
            .get::<_, AgentSession>(&key)
            .ok_or(ProtocolError::SessionNotFound)?;
        if !session.active {
            return Err(ProtocolError::SessionInactive);
        }
        if session.agent != agent {
            return Err(ProtocolError::SessionInactive);
        }
        if env.ledger().timestamp() >= session.expires_at {
            return Err(ProtocolError::SessionExpired);
        }
        if session.used_e8 + amount_e8 > session.limit_e8 {
            return Err(ProtocolError::SessionLimitExceeded);
        }
        session.used_e8 += amount_e8;
        env.storage().persistent().set(&key, &session);
        Ok(())
    }

    pub fn revoke_agent_session(
        env: Env,
        owner: Address,
        session_id: u32,
    ) -> Result<(), ProtocolError> {
        owner.require_auth_for_args((session_id,).into_val(&env));
        let key = DataKey::Session(owner.clone(), session_id);
        let mut session = env
            .storage()
            .persistent()
            .get::<_, AgentSession>(&key)
            .ok_or(ProtocolError::SessionNotFound)?;
        if session.active {
            let reserved_key = DataKey::ReservedAgentCredit(owner.clone());
            let reserved = env
                .storage()
                .persistent()
                .get::<_, i128>(&reserved_key)
                .unwrap_or(0);
            let unused_credit = session.limit_e8 - session.used_e8;
            env.storage()
                .persistent()
                .set(&reserved_key, &(reserved - unused_credit).max(0));
            session.active = false;
            env.storage().persistent().set(&key, &session);
        }
        Ok(())
    }

    pub fn agent_session(
        env: Env,
        owner: Address,
        session_id: u32,
    ) -> Result<AgentSession, ProtocolError> {
        env.storage()
            .persistent()
            .get::<_, AgentSession>(&DataKey::Session(owner, session_id))
            .ok_or(ProtocolError::SessionNotFound)
    }

    pub fn agent_session_count(env: Env, owner: Address) -> u32 {
        env.storage()
            .persistent()
            .get::<_, u32>(&DataKey::SessionCount(owner))
            .unwrap_or(0)
    }

    pub fn agent_credit_reserved(env: Env, owner: Address) -> i128 {
        env.storage()
            .persistent()
            .get::<_, i128>(&DataKey::ReservedAgentCredit(owner))
            .unwrap_or(0)
    }
}

fn get_instance<T: soroban_sdk::TryFromVal<Env, soroban_sdk::Val>>(
    env: &Env,
    key: &DataKey,
) -> Result<T, ProtocolError> {
    env.storage()
        .instance()
        .get::<_, T>(key)
        .ok_or(ProtocolError::NotInitialized)
}

fn require_admin(env: &Env) -> Result<(), ProtocolError> {
    get_instance::<Address>(env, &DataKey::Admin)?.require_auth();
    Ok(())
}

fn require_oracle(env: &Env) -> Result<(), ProtocolError> {
    get_instance::<Address>(env, &DataKey::Oracle)?.require_auth();
    Ok(())
}

fn assert_positive(amount: i128) -> Result<(), ProtocolError> {
    if amount <= 0 {
        Err(ProtocolError::InvalidAmount)
    } else {
        Ok(())
    }
}

fn collateral_config(env: &Env, token: &Address) -> Result<CollateralConfig, ProtocolError> {
    env.storage()
        .persistent()
        .get::<_, CollateralConfig>(&DataKey::Collateral(token.clone()))
        .ok_or(ProtocolError::CollateralNotSupported)
}

fn market_config(env: &Env, asset: &Symbol) -> Result<MarketConfig, ProtocolError> {
    env.storage()
        .persistent()
        .get::<_, MarketConfig>(&DataKey::Market(asset.clone()))
        .ok_or(ProtocolError::MarketNotSupported)
}

fn validate_price(price: &PricePoint, max_confidence_bps: u32) -> Result<(), ProtocolError> {
    if price.price_e8 <= 0 || price.confidence_e8 < 0 {
        return Err(ProtocolError::InvalidConfig);
    }
    if price.confidence_e8 * BPS / price.price_e8 > max_confidence_bps as i128 {
        return Err(ProtocolError::PriceConfidenceTooWide);
    }
    Ok(())
}

fn validate_oracle_update(
    env: &Env,
    price: &PricePoint,
    previous: Option<PricePoint>,
) -> Result<(), ProtocolError> {
    if price.published_at > env.ledger().timestamp() + MAX_ORACLE_FUTURE_SECONDS {
        return Err(ProtocolError::PriceTimestampInFuture);
    }
    if let Some(previous) = previous {
        if price.published_at <= previous.published_at {
            return Err(ProtocolError::PriceTimestampNotMonotonic);
        }
    }
    Ok(())
}

fn fresh_collateral_price(env: &Env, token: &Address) -> Result<PricePoint, ProtocolError> {
    let config = collateral_config(env, token)?;
    let price = env
        .storage()
        .persistent()
        .get::<_, PricePoint>(&DataKey::CollateralPrice(token.clone()))
        .ok_or(ProtocolError::PriceMissing)?;
    validate_price(&price, config.max_confidence_bps)?;
    ensure_fresh(env, &price)?;
    Ok(price)
}

fn fresh_market_price(env: &Env, asset: &Symbol) -> Result<PricePoint, ProtocolError> {
    let config = market_config(env, asset)?;
    let price = env
        .storage()
        .persistent()
        .get::<_, PricePoint>(&DataKey::MarketPrice(asset.clone()))
        .ok_or(ProtocolError::PriceMissing)?;
    validate_price(&price, config.max_confidence_bps)?;
    ensure_fresh(env, &price)?;
    Ok(price)
}

fn ensure_fresh(env: &Env, price: &PricePoint) -> Result<(), ProtocolError> {
    let max_age = get_instance::<u64>(env, &DataKey::MaxPriceAge)?;
    let now = env.ledger().timestamp();
    if now > price.published_at && now - price.published_at > max_age {
        return Err(ProtocolError::PriceStale);
    }
    Ok(())
}

fn token_value_e8(amount: i128, price_e8: i128) -> i128 {
    amount * price_e8 / TOKEN_SCALE
}

fn synthetic_value_e8(quantity_e8: i128, price_e8: i128) -> i128 {
    quantity_e8 * price_e8 / SYNTH_SCALE
}

fn dynamic_margin_bps(market: &MarketConfig) -> i128 {
    let skew = (market.open_interest_e8 * MAX_SKEW_BUFFER_BPS / market.debt_ceiling_e8)
        .min(MAX_SKEW_BUFFER_BPS);
    market.initial_margin_bps as i128 + skew
}

fn position_of(env: &Env, user: &Address, asset: &Symbol) -> i128 {
    env.storage()
        .persistent()
        .get::<_, i128>(&DataKey::Position(user.clone(), asset.clone()))
        .unwrap_or(0)
}

fn add_address_to_list(env: &Env, key: &DataKey, address: &Address) {
    let mut list = env
        .storage()
        .persistent()
        .get::<_, Vec<Address>>(key)
        .unwrap_or(Vec::new(env));
    if !list.iter().any(|current| current == *address) {
        list.push_back(address.clone());
        env.storage().persistent().set(key, &list);
    }
}

fn add_symbol_to_list(env: &Env, key: &DataKey, symbol: &Symbol) {
    let mut list = env
        .storage()
        .persistent()
        .get::<_, Vec<Symbol>>(key)
        .unwrap_or(Vec::new(env));
    if !list.iter().any(|current| current == *symbol) {
        list.push_back(symbol.clone());
        env.storage().persistent().set(key, &list);
    }
}

fn transfer_to_vault(env: &Env, token: &Address, from: &Address, amount: i128) {
    token::Client::new(env, token).transfer(from, &env.current_contract_address(), &amount);
}

fn transfer_from_vault(env: &Env, token: &Address, to: &Address, amount: i128) {
    token::Client::new(env, token).transfer(&env.current_contract_address(), to, &amount);
}

fn risk_for(env: &Env, user: &Address) -> Result<AccountRisk, ProtocolError> {
    let collateral_tokens = env
        .storage()
        .persistent()
        .get::<_, Vec<Address>>(&DataKey::UserCollaterals(user.clone()))
        .unwrap_or(Vec::new(env));
    let markets = env
        .storage()
        .persistent()
        .get::<_, Vec<Symbol>>(&DataKey::UserMarkets(user.clone()))
        .unwrap_or(Vec::new(env));
    let debt_tokens = env
        .storage()
        .persistent()
        .get::<_, Vec<Address>>(&DataKey::UserDebts(user.clone()))
        .unwrap_or(Vec::new(env));

    let mut cash_collateral_e8 = 0i128;
    for token in collateral_tokens.iter() {
        let deposit = env
            .storage()
            .persistent()
            .get::<_, i128>(&DataKey::Deposit(user.clone(), token.clone()))
            .unwrap_or(0);
        if deposit > 0 {
            let config = collateral_config(env, &token)?;
            let price = fresh_collateral_price(env, &token)?;
            cash_collateral_e8 +=
                token_value_e8(deposit, price.price_e8) * config.haircut_bps as i128 / BPS;
        }
    }

    let mut synthetic_value_e8_total = 0i128;
    let mut initial_margin_required_e8 = 0i128;
    let mut borrow_capacity_e8 = 0i128;
    for asset in markets.iter() {
        let position = position_of(env, user, &asset);
        if position > 0 {
            let market = market_config(env, &asset)?;
            let price = fresh_market_price(env, &asset)?;
            let value = synthetic_value_e8(position, price.price_e8);
            synthetic_value_e8_total += value;
            initial_margin_required_e8 += value * dynamic_margin_bps(&market) / BPS;
            borrow_capacity_e8 += value * market.borrow_ltv_bps as i128 / BPS;
        }
    }

    let mut debt_e8 = 0i128;
    for token in debt_tokens.iter() {
        let debt = env
            .storage()
            .persistent()
            .get::<_, i128>(&DataKey::Debt(user.clone(), token.clone()))
            .unwrap_or(0);
        if debt > 0 {
            let price = fresh_collateral_price(env, &token)?;
            debt_e8 += token_value_e8(debt, price.price_e8);
        }
    }

    let total_required = initial_margin_required_e8 + debt_e8;
    let total_support = cash_collateral_e8 + borrow_capacity_e8;
    let health_factor_bps = if total_required == 0 {
        1_000_000
    } else {
        total_support * BPS / total_required
    };
    // Debt must fit both the market LTV and the health-factor floor. Returning
    // the smaller of these limits keeps UI quotes and delegated credit budgets
    // aligned with the check enforced by `borrow`.
    let health_limited_debt_e8 =
        ((cash_collateral_e8 + borrow_capacity_e8) * BPS / LIQUIDATION_HF_BPS
            - initial_margin_required_e8)
            .max(0);
    let max_debt_e8 = borrow_capacity_e8.min(health_limited_debt_e8);
    let available_borrow_e8 = (max_debt_e8 - debt_e8).max(0);

    Ok(AccountRisk {
        cash_collateral_e8,
        synthetic_value_e8: synthetic_value_e8_total,
        initial_margin_required_e8,
        borrow_capacity_e8,
        debt_e8,
        available_borrow_e8,
        health_factor_bps,
    })
}

fn ensure_account_safe(
    cash_collateral_e8: i128,
    initial_margin_required_e8: i128,
    borrow_capacity_e8: i128,
    debt_e8: i128,
) -> Result<(), ProtocolError> {
    if cash_collateral_e8 < initial_margin_required_e8 {
        return Err(ProtocolError::InitialMarginInsufficient);
    }
    let total_required = initial_margin_required_e8 + debt_e8;
    if total_required == 0 {
        return Ok(());
    }
    let health = (cash_collateral_e8 + borrow_capacity_e8) * BPS / total_required;
    if health < LIQUIDATION_HF_BPS {
        return Err(ProtocolError::HealthFactorTooLow);
    }
    Ok(())
}

mod test;
