#![cfg(test)]

extern crate std;

use super::*;
use soroban_sdk::{
    testutils::{Address as _, Ledger},
    token::{Client as TokenClient, StellarAssetClient},
    Address, Env,
};

const E8: i128 = 100_000_000;
const E7: i128 = 10_000_000;

struct Fixture<'a> {
    env: Env,
    protocol: AsteraProtocolClient<'a>,
    user: Address,
    liquidator: Address,
    xlm: TokenClient<'a>,
    usdc: TokenClient<'a>,
    usdc_admin: StellarAssetClient<'a>,
}

fn fixture<'a>() -> Fixture<'a> {
    let env = Env::default();
    env.mock_all_auths();
    env.ledger().with_mut(|ledger| ledger.timestamp = 1_000_000);
    let admin = Address::generate(&env);
    let oracle = Address::generate(&env);
    let user = Address::generate(&env);
    let liquidator = Address::generate(&env);
    let xlm_sac = env.register_stellar_asset_contract_v2(admin.clone());
    let usdc_sac = env.register_stellar_asset_contract_v2(admin.clone());
    let xlm = TokenClient::new(&env, &xlm_sac.address());
    let usdc = TokenClient::new(&env, &usdc_sac.address());
    let xlm_admin = StellarAssetClient::new(&env, &xlm_sac.address());
    let usdc_admin = StellarAssetClient::new(&env, &usdc_sac.address());
    xlm_admin.mint(&user, &(100_000 * E7));
    usdc_admin.mint(&user, &(20_000 * E7));
    usdc_admin.mint(&liquidator, &(20_000 * E7));
    let protocol_id = env.register(AsteraProtocol, (admin, oracle, 86_400u64));
    let protocol = AsteraProtocolClient::new(&env, &protocol_id);
    protocol.set_collateral(&xlm.address, &Symbol::new(&env, "XLM"), &8_000, &200);
    protocol.set_collateral(&usdc.address, &Symbol::new(&env, "USDC"), &9_800, &50);
    protocol.set_market(
        &Symbol::new(&env, "sAAPL"),
        &15_000,
        &5_500,
        &100,
        &(1_000_000 * E8),
    );
    protocol.update_collateral_price(&xlm.address, &(25_000_000i128), &(10_000i128), &1_000_000);
    protocol.update_collateral_price(&usdc.address, &E8, &10_000, &1_000_000);
    protocol.update_market_price(
        &Symbol::new(&env, "sAAPL"),
        &(200 * E8),
        &(50_000i128),
        &1_000_000,
    );
    Fixture {
        env,
        protocol,
        user,
        liquidator,
        xlm,
        usdc,
        usdc_admin,
    }
}

fn fund_pool(f: &Fixture<'_>, amount: i128) {
    let provider = Address::generate(&f.env);
    f.usdc_admin.mint(&provider, &amount);
    f.protocol
        .supply_liquidity(&provider, &f.usdc.address, &amount);
}

#[test]
fn mint_borrow_repay_and_risk_are_enforced() {
    let f = fixture();
    fund_pool(&f, 5_000 * E7);
    f.protocol.deposit(&f.user, &f.usdc.address, &(10_000 * E7));
    f.protocol
        .mint(&f.user, &Symbol::new(&f.env, "sAAPL"), &(30 * E8));
    let risk = f.protocol.account_risk(&f.user);
    assert_eq!(risk.synthetic_value_e8, 6_000 * E8);
    // The 6 bps skew buffer is active at this open-interest level.
    assert_eq!(risk.initial_margin_required_e8, 900_240_000_000);
    assert_eq!(risk.borrow_capacity_e8, 3_300 * E8);
    assert!(risk.health_factor_bps > LIQUIDATION_HF_BPS);
    f.protocol.borrow(&f.user, &f.usdc.address, &(2_000 * E7));
    assert_eq!(
        f.protocol.debt_balance(&f.user, &f.usdc.address),
        2_000 * E7
    );
    f.protocol.repay(&f.user, &f.usdc.address, &(500 * E7));
    assert_eq!(
        f.protocol.debt_balance(&f.user, &f.usdc.address),
        1_500 * E7
    );
}

#[test]
fn borrowing_above_the_market_ltv_fails() {
    let f = fixture();
    fund_pool(&f, 5_000 * E7);
    f.protocol.deposit(&f.user, &f.usdc.address, &(10_000 * E7));
    f.protocol
        .mint(&f.user, &Symbol::new(&f.env, "sAAPL"), &(30 * E8));
    assert!(f
        .protocol
        .try_borrow(&f.user, &f.usdc.address, &(3_301 * E7))
        .is_err());
}

#[test]
fn available_borrow_reserves_the_health_floor() {
    let f = fixture();
    fund_pool(&f, 5_000 * E7);
    f.protocol.deposit(&f.user, &f.usdc.address, &(10_000 * E7));
    f.protocol
        .mint(&f.user, &Symbol::new(&f.env, "sAAPL"), &(30 * E8));
    let risk = f.protocol.account_risk(&f.user);
    assert!(risk.available_borrow_e8 < risk.borrow_capacity_e8);
    // $3,000 is below the 55% market LTV but would break the 1.10x HF floor.
    assert!(f
        .protocol
        .try_borrow(&f.user, &f.usdc.address, &(3_000 * E7))
        .is_err());
}

#[test]
fn stale_oracle_prices_block_new_risk() {
    let f = fixture();
    f.env
        .ledger()
        .with_mut(|ledger| ledger.timestamp = 1_000_000 + 86_401);
    assert!(f
        .protocol
        .try_deposit(&f.user, &f.usdc.address, &(1_000 * E7))
        .is_err());
}

#[test]
fn oracle_updates_reject_replays_and_future_timestamps() {
    let f = fixture();
    assert!(f
        .protocol
        .try_update_market_price(
            &Symbol::new(&f.env, "sAAPL"),
            &(201 * E8),
            &(50_000i128),
            &1_000_000,
        )
        .is_err());
    assert!(f
        .protocol
        .try_update_market_price(
            &Symbol::new(&f.env, "sAAPL"),
            &(201 * E8),
            &(50_000i128),
            &1_000_061,
        )
        .is_err());
}

#[test]
fn xlm_collateral_applies_the_configured_haircut() {
    let f = fixture();
    f.protocol.deposit(&f.user, &f.xlm.address, &(1_000 * E7));
    let risk = f.protocol.account_risk(&f.user);
    // 1,000 XLM at $0.25 with a 20% haircut.
    assert_eq!(risk.cash_collateral_e8, 200 * E8);
}

#[test]
fn liquidator_can_take_a_discounted_vault_position_after_health_breaks() {
    let f = fixture();
    fund_pool(&f, 5_000 * E7);
    f.protocol.deposit(&f.user, &f.xlm.address, &(60_000 * E7));
    f.protocol
        .mint(&f.user, &Symbol::new(&f.env, "sAAPL"), &(30 * E8));
    f.protocol.borrow(&f.user, &f.usdc.address, &(2_500 * E7));
    // A severe XLM and equity drawdown breaks the margin health factor.
    f.protocol
        .update_collateral_price(&f.xlm.address, &(4_000_000i128), &(10_000i128), &1_000_001);
    f.protocol.update_market_price(
        &Symbol::new(&f.env, "sAAPL"),
        &(60 * E8),
        &(10_000i128),
        &1_000_001,
    );
    let risk = f.protocol.account_risk(&f.user);
    assert!(risk.health_factor_bps < LIQUIDATION_HF_BPS);
    let seized = f.protocol.liquidate(
        &f.liquidator,
        &f.user,
        &f.usdc.address,
        &(500 * E7),
        &Symbol::new(&f.env, "sAAPL"),
    );
    assert!(seized > 0);
    assert!(
        f.protocol
            .position(&f.liquidator, &Symbol::new(&f.env, "sAAPL"))
            > 0
    );
}

#[test]
fn agent_session_is_bounded_and_revocable() {
    let f = fixture();
    f.protocol.deposit(&f.user, &f.usdc.address, &(10_000 * E7));
    f.protocol
        .mint(&f.user, &Symbol::new(&f.env, "sAAPL"), &(30 * E8));
    let agent = Address::generate(&f.env);
    let id = f
        .protocol
        .create_agent_session(&f.user, &agent, &(500 * E8), &1, &(1_500_000u64));
    assert_eq!(f.protocol.agent_credit_reserved(&f.user), 500 * E8);
    assert!(f
        .protocol
        .try_create_agent_session(&f.user, &Address::generate(&f.env), &(2_500 * E8), &1, &(1_500_000u64))
        .is_err());
    f.protocol
        .consume_agent_credit(&f.user, &id, &agent, &(125 * E8));
    assert!(f
        .protocol
        .try_consume_agent_credit(&f.user, &id, &agent, &(376 * E8))
        .is_err());
    f.protocol.revoke_agent_session(&f.user, &id);
    assert_eq!(f.protocol.agent_credit_reserved(&f.user), 125 * E8);
    assert_eq!(f.protocol.agent_session_count(&f.user), 1);
    assert!(f
        .protocol
        .try_consume_agent_credit(&f.user, &id, &agent, &(1 * E8))
        .is_err());
}
