# astera

astera is a credit layer for synthetic real-world assets on Stellar.

It lets users mint synthetic exposure to assets such as stocks, ETFs, commodities, and indices, then use that exposure as collateral to borrow USDC without selling their position. The goal is simple: keep market exposure while unlocking usable liquidity.

## What astera Does

astera turns synthetic assets into productive capital.

Users can:

- Deposit USDC on Stellar
- Mint synthetic real-world assets
- Use synthetic positions as collateral
- Borrow USDC against collateralized exposure
- Monitor loan-to-value, health factor, oracle pricing, and liquidation risk
- Delegate controlled agent spending through intent-based x402 sessions

## Why It Matters

Investors often need liquidity without wanting to sell long-term positions. Selling can interrupt exposure, reduce upside, and create operational or tax friction.

astera brings the lending model used across crypto-native assets to synthetic real-world assets. A user can keep exposure to a market while borrowing stablecoin liquidity against it.

## Core Protocol Layers

### Synthetic Engine

Mints and burns synthetic real-world assets while enforcing collateral ratios and pricing rules.

### Oracle Layer

Uses Pyth price feeds to value synthetic assets, collateral positions, and borrowing limits.

### Credit Engine

Manages loan-to-value calculations, health factors, borrowing power, and liquidation logic.

### Payment Layer

Routes borrowed USDC through Stellar-based payment flows and x402-compatible agent payments.

### Delegated Agent Sessions

Users can assign bounded credit to an AI agent by defining:

- Intent
- Credit limit
- Allowed categories
- Risk constraints
- Expiry
- Revocation permissions

The agent can then make approved x402 purchases from the user's collateral-backed credit line, without requiring the user to manually pre-fund every transaction.

## Example Flow

1. A user deposits USDC on Stellar.
2. astera mints synthetic exposure to selected real-world assets.
3. The user collateralizes the synthetic position.
4. Pyth oracles update collateral value and borrowing power.
5. The user borrows USDC while keeping exposure.
6. The user can spend directly or delegate a controlled credit limit to an AI agent.

## Built On

- Stellar
- Soroban smart contracts
- USDC
- Pyth oracle feeds
- x402 payment rails
- Next.js

## Development

Install dependencies:

```bash
npm install
```

Run the development server:

```bash
npm run dev
```

Create a production build:

```bash
npm run build
```

## Product Vision

astera is designed to become the capital layer where synthetic exposure, collateral-backed credit, and programmable agent payments meet.

Instead of choosing between holding exposure and accessing liquidity, users can do both.
