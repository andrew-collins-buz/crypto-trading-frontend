/** PoC fake data — used when live backend/indexer/CEX is unavailable. */

import type { Overview, WalletRow } from "./api";

const now = () => new Date().toISOString();

const WALLETS: WalletRow[] = [
  {
    address: "0x71C7656EC7ab88b098defB751B7401B5f6d8976F",
    first_seen_block: 18_420_100,
    last_seen_block: 18_421_880,
    tx_count: 142,
    total_value_wei: "48500000000000000000",
    updated_at: now(),
  },
  {
    address: "0xAb5801a7D398351b8bE11C439e05C5B3259aeC9B",
    first_seen_block: 18_419_200,
    last_seen_block: 18_421_750,
    tx_count: 89,
    total_value_wei: "22100000000000000000",
    updated_at: now(),
  },
  {
    address: "0x1234567890123456789012345678901234567890",
    first_seen_block: 18_418_500,
    last_seen_block: 18_421_600,
    tx_count: 56,
    total_value_wei: "8700000000000000000",
    updated_at: now(),
  },
  {
    address: "0x9876543210987654321098765432109876543210",
    first_seen_block: 18_417_900,
    last_seen_block: 18_421_400,
    tx_count: 34,
    total_value_wei: "3100000000000000000",
    updated_at: now(),
  },
];

const TXS: Overview["recentTransactions"] = [
  {
    hash: "0xabc1111111111111111111111111111111111111111111111111111111111111",
    from_address: WALLETS[0].address,
    to_address: WALLETS[1].address,
    value_wei: "1500000000000000000",
    block_number: "18421880",
    block_timestamp: now(),
  },
  {
    hash: "0xabc2222222222222222222222222222222222222222222222222222222222222",
    from_address: WALLETS[1].address,
    to_address: WALLETS[2].address,
    value_wei: "420000000000000000",
    block_number: "18421840",
    block_timestamp: now(),
  },
  {
    hash: "0xabc3333333333333333333333333333333333333333333333333333333333333",
    from_address: WALLETS[2].address,
    to_address: WALLETS[0].address,
    value_wei: "2800000000000000000",
    block_number: "18421790",
    block_timestamp: now(),
  },
  {
    hash: "0xabc4444444444444444444444444444444444444444444444444444444444444",
    from_address: WALLETS[3].address,
    to_address: WALLETS[1].address,
    value_wei: "950000000000000000",
    block_number: "18421720",
    block_timestamp: now(),
  },
];

const CEX_BASE: Record<
  string,
  { last: number; change: number; volume: number }
> = {
  BTCUSDT: { last: 64_820, change: 1.84, volume: 18_420.5 },
  ETHUSDT: { last: 3_412.5, change: -0.92, volume: 142_880.2 },
  SOLUSDT: { last: 148.6, change: 3.21, volume: 980_440.0 },
};

function levels(mid: number, side: "bid" | "ask", n = 10) {
  const rows = [];
  for (let i = 0; i < n; i++) {
    const delta = (i + 1) * (mid * 0.00035);
    const price = side === "bid" ? mid - delta : mid + delta;
    const amount = Number((0.35 + Math.random() * 2.4).toFixed(4));
    rows.push({ price: Number(price.toFixed(2)), amount, total: Number((price * amount).toFixed(2)) });
  }
  return rows;
}

export const pocMock = {
  overview: (): Overview => ({
    phase: 0,
    disclaimer:
      "Phase 0 PoC — demo data only. No live indexer or ML fraud scores.",
    stats: {
      transactionCount: 1_284,
      walletCount: 96,
      predictionCount: 12,
      volumeEthApprox: 842.35,
      lastIndexedBlock: 18_421_880,
      latestBlock: 18_421_892,
      catchingUp: false,
    },
    registry: {
      configured: true,
      address: "0x5FbDB2315678afecb367f032d93F642f64180aa3",
      predictionCount: 12,
      message: "PoC registry (demo)",
    },
    recentTransactions: TXS,
  }),

  wallets: (limit = 20) => ({
    wallets: WALLETS.slice(0, limit),
    note: "PoC demo wallets",
  }),

  wallet: (address: string) => ({
    address,
    first_seen_block: 18_420_000,
    last_seen_block: 18_421_880,
    tx_count: 42,
    total_value_wei: "12000000000000000000",
    recent_transactions: TXS.filter(
      (t) =>
        t.from_address.toLowerCase() === address.toLowerCase() ||
        t.to_address?.toLowerCase() === address.toLowerCase()
    ),
    note: "PoC demo wallet detail",
  }),

  transactions: () => ({ transactions: TXS }),

  search: (q: string) => {
    const needle = q.toLowerCase();
    return {
      wallets: WALLETS.filter((w) => w.address.toLowerCase().includes(needle)),
      transactions: TXS.filter(
        (t) =>
          t.hash.toLowerCase().includes(needle) ||
          t.from_address.toLowerCase().includes(needle) ||
          (t.to_address?.toLowerCase().includes(needle) ?? false)
      ),
    };
  },

  activity: () => ({
    events: [
      {
        id: 1,
        type: "tx_indexed",
        payload: { hash: TXS[0].hash, block: 18_421_880 },
        created_at: now(),
      },
      {
        id: 2,
        type: "wallet_seen",
        payload: { address: WALLETS[0].address },
        created_at: now(),
      },
      {
        id: 3,
        type: "prediction_demo",
        payload: { wallet: WALLETS[1].address },
        created_at: now(),
      },
    ],
  }),

  analyticsBlocks: () => {
    // Organic PoC series (deterministic, not a sawtooth)
    const txSeed = [
      11, 13, 12, 15, 18, 17, 21, 19, 16, 14, 15, 20, 24, 22, 19, 17, 18, 23, 21, 18, 16, 19, 22, 20,
    ];
    const volSeed = [
      0.82, 0.95, 0.88, 1.12, 1.45, 1.38, 1.72, 1.55, 1.28, 1.05, 1.18, 1.62, 2.05, 1.88, 1.52, 1.34,
      1.41, 1.92, 1.74, 1.48, 1.22, 1.56, 1.85, 1.68,
    ];
    return {
      series: txSeed.map((txCount, i) => ({
        block: 18_421_860 + i,
        txCount,
        volumeEth: volSeed[i],
      })),
    };
  },

  predictions: () => ({
    predictions: [
      {
        id: 1,
        wallet: WALLETS[0].address,
        score: 0.82,
        label: "elevated_activity",
        created_at: now(),
      },
      {
        id: 2,
        wallet: WALLETS[1].address,
        score: 0.41,
        label: "baseline",
        created_at: now(),
      },
    ],
    disclaimer: "PoC demo predictions — not live ML output.",
  }),

  registry: (): Overview["registry"] => ({
    configured: true,
    address: "0x5FbDB2315678afecb367f032d93F642f64180aa3",
    predictionCount: 12,
    message: "PoC registry (demo)",
  }),

  modelMetrics: () => ({
    available: false,
    phase: 0,
    message: "Model metrics require Phase 1 AI/ML — showing PoC shell only.",
  }),

  aiStatus: () => ({
    reachable: false,
    message: "PoC mode — AI service not required.",
  }),

  cexTicker: (symbol = "BTCUSDT") => {
    const key = symbol.toUpperCase();
    const base = CEX_BASE[key] ?? CEX_BASE.BTCUSDT;
    const last = base.last;
    const spread = last * 0.00012;
    return {
      venue: "poc-demo",
      ticker: {
        symbol: key,
        lastPrice: last,
        bidPrice: Number((last - spread).toFixed(2)),
        askPrice: Number((last + spread).toFixed(2)),
        priceChangePercent: base.change,
        highPrice: Number((last * 1.018).toFixed(2)),
        lowPrice: Number((last * 0.982).toFixed(2)),
        volume: base.volume,
        quoteVolume: Number((base.volume * last).toFixed(2)),
      },
    };
  },

  cexDepth: (symbol = "BTCUSDT") => {
    const key = symbol.toUpperCase();
    const mid = (CEX_BASE[key] ?? CEX_BASE.BTCUSDT).last;
    return {
      symbol: key,
      venue: "poc-demo",
      bids: levels(mid, "bid"),
      asks: levels(mid, "ask"),
    };
  },

  cexTrades: (symbol = "BTCUSDT") => {
    const key = symbol.toUpperCase();
    const mid = (CEX_BASE[key] ?? CEX_BASE.BTCUSDT).last;
    const t0 = Date.now();
    return {
      symbol: key,
      trades: Array.from({ length: 24 }, (_, i) => {
        const side = i % 2 === 0 ? "buy" : "sell";
        const drift = (i % 5) * 0.15 * (side === "buy" ? 1 : -1);
        return {
          id: 10_000 + i,
          price: Number((mid + drift).toFixed(2)),
          qty: Number((0.01 + (i % 7) * 0.037).toFixed(4)),
          time: t0 - i * 14_000,
          side,
        };
      }),
    };
  },

  dexPairs: (q = "ETH") => {
    const query = q.trim() || "ETH";
    const base = query.toUpperCase().slice(0, 8);
    return {
      venue: "poc-demo",
      query,
      pairs: [
        {
          dexId: "uniswap",
          url: "https://dexscreener.com/ethereum",
          pairAddress: "0xpair000000000000000000000000000000000001",
          base,
          quote: "USDT",
          priceUsd: base === "ETH" ? 3412.5 : base === "BTC" ? 64820 : 1.24,
          liquidityUsd: 1_240_000,
          volume24h: 890_400,
          priceChange24h: 1.35,
          txns24h: 4_820,
        },
        {
          dexId: "uniswap",
          url: "https://dexscreener.com/ethereum",
          pairAddress: "0xpair000000000000000000000000000000000002",
          base,
          quote: "USDC",
          priceUsd: base === "ETH" ? 3411.8 : base === "BTC" ? 64790 : 1.23,
          liquidityUsd: 980_200,
          volume24h: 612_050,
          priceChange24h: -0.42,
          txns24h: 3_110,
        },
        {
          dexId: "sushiswap",
          url: "https://dexscreener.com/ethereum",
          pairAddress: "0xpair000000000000000000000000000000000003",
          base,
          quote: "WETH",
          priceUsd: base === "ETH" ? 1 : 0.048,
          liquidityUsd: 420_800,
          volume24h: 188_220,
          priceChange24h: 0.18,
          txns24h: 940,
        },
      ],
    };
  },

  dexTokens: () => ({
    tokens: [
      { symbol: "ETH", name: "Ether", address: "0xeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee", decimals: 18 },
      { symbol: "WETH", name: "Wrapped Ether", address: "0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2", decimals: 18 },
      { symbol: "USDC", name: "USD Coin", address: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48", decimals: 6 },
    ],
  }),
};

/** PoC mocks on by default; set VITE_POC_MOCK=false to use live API only. */
export function usePocMock() {
  return import.meta.env.VITE_POC_MOCK !== "false";
}
