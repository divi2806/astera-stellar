# astera

astera is a synthetic RWA credit protocol on Stellar. It turns collateral into
oracle-priced market exposure and lets users borrow liquidity without selling
that exposure.

The product pairs a clean portfolio interface with a Soroban vault that tracks
collateral, synthetic positions, debt, health, liquidation eligibility, and
delegated agent budgets.

## Product flow

1. Deposit XLM or Circle USDC into an isolated Soroban vault.
2. Select a market and mint a synthetic position using a Pyth Core price.
3. Use the synthetic position's risk-adjusted value to borrow XLM or USDC.
4. Repay debt, burn exposure, and withdraw collateral when the account remains
   above the protocol's health threshold.

Synthetic positions in this testnet vault are non-transferable claims. This
keeps the risk engine, oracle rules, and liquidation path isolated while the
transferable-token layer remains an audit-bound production concern.

## Markets

The app includes 20 Pyth-backed markets, each with a displayed Core feed ID
and Beta feed ID:

- 15 equities: AAPL, MSFT, NVDA, AMZN, GOOGL, META, TSLA, NFLX, COIN, PLTR,
  HOOD, ABNB, RKLB, ORCL, and IBM.
- 4 ETFs: SPY, QQQ, IWM, and DIA.
- 1 RWA: GLD.

## Risk model

The protocol enforces a different risk profile for each collateral asset and
synthetic market:

- XLM is credited at an 80% collateral factor; USDC at 98%.
- Synthetic initial margin ranges from 145% to 180%, by market volatility.
- Borrow LTV ranges from 40% to 60%.
- A dynamic skew buffer increases margin as market open interest approaches
  its debt ceiling.
- Pyth price freshness and confidence bounds are checked for collateral,
  minting, borrowing, and liquidation.
- Liquidation begins below a 1.10x health factor and uses an 8% bonus.

## Delegated agent credit

An owner can create a revocable on-chain agent session with an agent address,
credit limit, risk level, expiry, amount used, and active status. The x402
facilitator is responsible for verifying the request's intent and category
policy before it consumes that budget.

## Stack

- Next.js App Router, React, TypeScript, and local Instrument Serif
- Stellar JavaScript SDK and Freighter wallet signing
- Stellar Testnet and Soroban contracts written with `soroban-sdk`
- Pyth Hermes Core prices, with Core and Beta feed IDs exposed in the UI
- Circle USDC testnet asset contract and Stellar XLM asset contract

## Run the app

```bash
npm install
npm run dev
```

Open [http://localhost:3000/app](http://localhost:3000/app). To transact,
connect Freighter configured for Stellar Testnet and fund the wallet with
testnet XLM. Circle testnet USDC can be used after it has been added to the
wallet and supplied to the pool by a liquidity provider.

## Verify

```bash
npm run typecheck
npm run build
cargo test --manifest-path contracts/Cargo.toml
stellar contract build --manifest-path contracts/Cargo.toml --out-dir contracts/target/wasm
```

## Testnet contract

```text
CCJXWUAAGQEBBIAS7VBVZ2QQRHSUZIAXWP7YDHGEHK5KEB4XFBP5XJEI
```

Inspect it in [Stellar Lab](https://lab.stellar.org/r/testnet/contract/CCJXWUAAGQEBBIAS7VBVZ2QQRHSUZIAXWP7YDHGEHK5KEB4XFBP5XJEI).

Refresh the oracle relay and market configuration from a funded local Stellar
CLI identity:

```bash
STELLAR_TESTNET_IDENTITY=your-testnet-alias ./scripts/configure-testnet.sh
```

The command refreshes prices and configuration. Add
`SEED_XLM_LIQUIDITY=1` only when intentionally providing 2,000 testnet XLM of
pool liquidity.
