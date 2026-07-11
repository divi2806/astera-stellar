# astera Soroban Protocol

The `astera-protocol` contract is the testnet vault for collateral, synthetic
RWA positions, credit, liquidation, and delegated agent budgets.

## Contract model

The testnet implementation keeps synthetic positions as non-transferable
claims inside the Soroban vault. This lets the protocol enforce its risk model
before introducing transferable synthetic tokens. A production token and
trustless oracle receiver are separate audit-bound components.

The contract supports:

- XLM, USDC, and configured Stellar asset-contract collateral
- Per-market initial margins, borrow LTVs, debt ceilings, and skew buffers
- Pyth-priced collateral and synthetic market values
- Mint, burn, borrow, repay, withdraw, and liquidation paths
- Revocable delegated-agent credit limits

## Local verification

```bash
cargo test --manifest-path contracts/Cargo.toml
stellar contract build --manifest-path contracts/Cargo.toml --out-dir contracts/target/wasm
```

## Testnet configuration

The application defaults to this Stellar Testnet contract:

```text
CC23XANUQKUXAU3ADPA3WMMRYHJTV6JPACSUY3JLP75MRATPFU5T3O6V
```

`scripts/configure-testnet.sh` registers the supported collateral and market
configuration, then submits fresh Pyth Core prices through the testnet relay.
It expects a funded local Stellar CLI identity and never reads a secret from
the repository.

```bash
STELLAR_TESTNET_IDENTITY=your-testnet-alias ./scripts/configure-testnet.sh
```

To intentionally add 2,000 testnet XLM of pool liquidity during that run:

```bash
SEED_XLM_LIQUIDITY=1 STELLAR_TESTNET_IDENTITY=your-testnet-alias ./scripts/configure-testnet.sh
```
