# Hive Network — Frontend

React trader desk for Hive Network (Agent Hub + CEX/DEX + watchlist).

## Setup

```bash
cd dapp/frontend
npm install
cp .env.example .env
```

`.env`:

```env
VITE_BACKEND_URL=https://crypto-trading-backend.vercel.app
VITE_CHAIN_ID=31337
VITE_PREDICTION_REGISTRY_ADDRESS=
```

## Run

```bash
npm run dev
```

Open http://127.0.0.1:5173

Vite proxies `/api` (except local price/log writes) to `VITE_BACKEND_URL`.

## Screens

| Tab | Path |
|-----|------|
| Agent Hub | `/` |
| CEX / DEX | `/markets` |
| Watchlist | `/wallets` |
| Tx monitor | `/transactions` |
| Predictions | `/predictions` |

## Contracts

```bash
npm run contracts:install
npm run contracts:node
npm run contracts:deploy
```
