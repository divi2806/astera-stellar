# astera

astera is a synthetic RWA credit protocol on Stellar. It lets a user deposit
XLM or Circle USDC, mint oracle-priced synthetic market exposure, and borrow
liquidity without selling that exposure.

The application and Soroban vault are designed around one simple route:

1. Deposit eligible collateral into an isolated vault.
2. Mint a selected synthetic market position from its Pyth price.
3. Borrow XLM or USDC against the risk-adjusted synthetic position.
4. Repay, burn, and withdraw when the account returns inside its safety limits.

## Product Surface

- `/app`: collateral and synthetic-mint workflow with a live risk preview.
- `/markets`: 20 market directory with live Pyth Core price, Core/Beta feed
  IDs, initial margin, and LTV.
- `/portfolio`: contract-read collateral, synthetic exposure, debt, capacity,
  and health factor.
- `/borrow`: borrow and repay XLM or USDC using the contract-reported limit.
- `/agent`: create a revocable, bounded delegated-credit session for an agent.

All market marks are bundled as local, real SVG assets. See
[asset sources](docs/ASSET_SOURCES.md) for issuer and brand provenance.

## Markets

| Type | Markets |
| --- | --- |
| Equities | AAPL, MSFT, NVDA, AMZN, GOOGL, META, TSLA, NFLX, COIN, PLTR, HOOD, ABNB, RKLB, ORCL, IBM |
| ETFs | SPY, QQQ, IWM, DIA |
| RWA | GLD |

Every entry stores a Pyth Core feed ID used for live Hermes display and a Pyth
Beta feed ID for market validation and observability. The Testnet relay submits
the Core price snapshot that the contract uses for risk checks.

## Collateral And Risk Math

All accounting is USD-denominated at `1e8` precision. Stellar token amounts
use their native `1e7` precision and synthetic quantities use `1e8`.

- **Adjusted cash collateral**: `C = sum(amount * price * haircut)`.
  XLM uses an 80% factor and USDC uses 98%.
- **Synthetic position value**: `V_i = quantity_i * PythPrice_i`.
- **Dynamic margin**: `M_i = baseMargin_i + min(800 bps, openInterest_i /
  debtCeiling_i * 800 bps)`. Base margins range from 145% to 180%.
- **Initial margin requirement**: `I = sum(V_i * M_i)`.
- **Market borrow capacity**: `B = sum(V_i * borrowLTV_i)`, where market LTVs
  range from 40% to 60%.
- **Debt value**: `D = sum(borrowedTokenAmount * PythPrice_token)`.
- **Health factor**: `HF = (C + B) / (I + D)`.
- **Available credit**: `max(0, min(B, ((C + B) / 1.10) - I) - D)`. This means
  a quoted borrow amount is limited by both market LTV and the 1.10x health
  threshold, rather than only by LTV.

Minting, borrowing, burning, and withdrawal all recompute this risk model.
The contract refuses an action that would leave cash collateral below initial
margin or health below the liquidation threshold.

## Safety Guards

- Collateral and synthetic market prices must exist, be positive, and remain
  within their configured Pyth confidence bounds.
- Contract prices expire after 86,400 seconds.
- Oracle updates reject timestamps more than 60 seconds in the future and
  reject non-increasing timestamps, preventing a replay from replacing a newer
  snapshot.
- Each market has a debt ceiling and a bounded 0-800 bps open-interest skew
  buffer.
- Borrowing checks pool liquidity, synthetic LTV, initial margin, and the
  1.10x health floor before releasing any collateral asset.
- Users may only burn positions or withdraw collateral if the post-action
  account remains safe.
- Liquidation can occur below 1.10x health. A liquidator repays a selected
  debt asset and receives 108% of the repayment value as vaulted synthetic
  exposure, subject to the borrower having enough of that market.

## Delegated Agent Credit

An agent session stores an owner, agent Stellar address, credit limit, amount
used, risk level, expiry, and active flag. The protocol accepts risk levels
`1` through `3` and reserves the aggregate active-session limit against the
owner's available credit, so multiple sessions cannot overcommit the same
collateral-backed line. When revoked, only unused reserved credit is released.

The agent must authorize consumption of a session and cannot exceed its limit,
operate after expiry, or use a revoked session. An x402 facilitator must still
validate intent, merchant category, and payment policy before calling the
agent-credit flow; that off-chain policy is intentionally not faked inside the
contract.

## Testnet Model

This is a Testnet vault implementation. Synthetic positions are
non-transferable vault claims rather than circulating tokens, and the Pyth
Core snapshot is submitted by an allow-listed relay after fetching Hermes.
These boundaries keep the risk engine isolated while a transferable-token
layer, trustless oracle receiver, liquidity-provider redemption, and x402
facilitator remain separate production and audit workstreams.

## Testnet Contract

```text
CC23XANUQKUXAU3ADPA3WMMRYHJTV6JPACSUY3JLP75MRATPFU5T3O6V
```

Inspect it in [Stellar Lab](https://lab.stellar.org/r/testnet/contract/CC23XANUQKUXAU3ADPA3WMMRYHJTV6JPACSUY3JLP75MRATPFU5T3O6V).

## Stack

- Next.js App Router, React, TypeScript, SF Pro, and Instrument Serif
- Stellar JavaScript SDK and Freighter Testnet wallet signing
- Soroban smart contract written with `soroban-sdk`
- Stellar Testnet XLM and Circle USDC asset contracts
- Pyth Hermes Core API, Core/Beta feed metadata, and a configured Testnet relay

## Run Locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000/app](http://localhost:3000/app). Use Freighter on
Stellar Testnet with funded testnet XLM. USDC borrowing requires Circle testnet
USDC liquidity to be supplied to the matching pool.

Optional environment values are listed in `.env.example`. Pyth API credentials
remain server-only and must never use a `NEXT_PUBLIC_` prefix.

## Configure A Testnet Deployment

`scripts/configure-testnet.sh` registers collateral, all market parameters,
and fresh Pyth Core price snapshots from a funded local Stellar CLI identity.

```bash
STELLAR_TESTNET_IDENTITY=your-testnet-alias ./scripts/configure-testnet.sh
```

Set `SEED_XLM_LIQUIDITY=1` only when intentionally adding 2,000 testnet XLM
to the XLM borrowing pool.

## Verify

```bash
npm run typecheck
npm run build
cargo test --manifest-path contracts/Cargo.toml
stellar contract build --manifest-path contracts/Cargo.toml --out-dir contracts/target/wasm
```

The contract tests cover stale price rejection, oracle timestamp ordering,
collateral haircuts, health-limited borrowing, LTV limits, liquidation,
delegated-credit reservation, agent consumption, and revocation.
