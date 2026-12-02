import { pocMock, usePocMock } from "./pocMock";

declare global {
  interface Window {
    __HIVE__?: {
      backendUrl?: string;
      upstreamBackend?: string;
      wsUrl?: string;
      chainId?: number;
      registryAddress?: string;
      offline?: boolean;
    };
  }
}

/** Always the env backend — no runtime override, no gate */
export function getApiBase(): string {
  return (import.meta.env.VITE_BACKEND_URL || "http://localhost:4000").replace(/\/$/, "");
}

/** True when /api/health (or upstream) responds OK. Offline mode skips the check. */
export async function checkBackendHealth(timeoutMs = 2500): Promise<boolean> {
  if (typeof window !== "undefined" && window.__HIVE__?.offline) return true;

  const upstream = (
    (typeof window !== "undefined" && window.__HIVE__?.upstreamBackend) ||
    getApiBase()
  ).replace(/\/$/, "");

  // Prefer same-origin /api (Vite proxy) to avoid CORS; then hit upstream directly.
  const candidates = ["/api/health", `${upstream}/api/health`];

  for (const url of candidates) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
      if (res.ok) return true;
    } catch {
      /* try next */
    }
  }
  return false;
}

/** Price/log writes stay on this app (Vite local logger → logs/) */
function loggerApiBase(): string {
  if (typeof window !== "undefined") return "";
  return getApiBase();
}

async function get<T>(path: string, base = getApiBase()): Promise<T> {
  const res = await fetch(`${base}${path}`);
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error((body as { error?: string }).error ?? `Request failed: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

async function post<T>(path: string, body: unknown, base = getApiBase()): Promise<T> {
  const res = await fetch(`${base}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error((data as { error?: string }).error ?? `Request failed: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

/** Live first; on failure (or PoC mode) return mock. Keeps /api/prices local logger untouched. */
async function getOrMock<T>(path: string, mock: () => T, base = getApiBase()): Promise<T> {
  if (usePocMock()) return mock();
  try {
    return await get<T>(path, base);
  } catch {
    return mock();
  }
}

export type Overview = {
  phase: number;
  disclaimer: string;
  stats: {
    transactionCount: number;
    walletCount: number;
    predictionCount?: number;
    volumeEthApprox?: number;
    lastIndexedBlock: number;
    latestBlock: number | null;
    catchingUp: boolean;
  };
  registry: {
    configured: boolean;
    address: string | null;
    predictionCount: number;
    message?: string;
    error?: string;
  };
  recentTransactions: Array<{
    hash: string;
    from_address: string;
    to_address: string | null;
    value_wei: string;
    block_number: string;
    block_timestamp?: string | null;
  }>;
};

export type WalletRow = {
  address: string;
  first_seen_block: number | null;
  last_seen_block: number | null;
  tx_count: number;
  total_value_wei: string;
  updated_at: string;
};

export const api = {
  overview: () => getOrMock<Overview>("/api/overview", () => pocMock.overview()),
  wallets: (limit = 20) =>
    getOrMock<{ wallets: WalletRow[]; note: string }>(
      `/api/wallets?limit=${limit}`,
      () => pocMock.wallets(limit)
    ),
  wallet: (address: string) =>
    getOrMock<Record<string, unknown>>(`/api/wallets/${address}`, () => pocMock.wallet(address)),
  transactions: (params?: { address?: string; minEth?: number; limit?: number }) => {
    const q = new URLSearchParams();
    if (params?.address) q.set("address", params.address);
    if (params?.minEth != null) q.set("minEth", String(params.minEth));
    q.set("limit", String(params?.limit ?? 50));
    return getOrMock<{ transactions: Overview["recentTransactions"] }>(
      `/api/transactions?${q}`,
      () => pocMock.transactions()
    );
  },
  search: (q: string) =>
    getOrMock<{
      wallets: WalletRow[];
      transactions: Overview["recentTransactions"];
    }>(`/api/search?q=${encodeURIComponent(q)}`, () => pocMock.search(q)),
  activity: () =>
    getOrMock<{ events: Array<{ id: number; type: string; payload: unknown; created_at: string }> }>(
      "/api/activity?limit=40",
      () => pocMock.activity()
    ),
  analyticsBlocks: () =>
    getOrMock<{ series: Array<{ block: number; txCount: number; volumeEth: number }> }>(
      "/api/analytics/blocks?limit=24",
      () => pocMock.analyticsBlocks()
    ),
  predictions: () =>
    getOrMock<{
      predictions: Array<Record<string, unknown>>;
      disclaimer: string;
    }>("/api/predictions", () => pocMock.predictions()),
  registry: () => getOrMock<Overview["registry"]>("/api/registry", () => pocMock.registry()),
  modelMetrics: () =>
    getOrMock<{ available: boolean; phase: number; message: string }>(
      "/api/model-metrics",
      () => pocMock.modelMetrics()
    ),
  aiStatus: () =>
    getOrMock<{ reachable: boolean; message?: string }>("/api/ai/status", () => pocMock.aiStatus()),
  submitDemoPrediction: (wallet: string) =>
    usePocMock()
      ? Promise.resolve({ ok: true, wallet, source: "poc-demo" })
      : post("/api/predictions/demo", {
          wallet,
          metadata: { source: "dashboard-demo" },
        }),
  prices: () =>
    get<{
      filename: string;
      content: string;
      timestamp: string;
      prices: Array<{
        symbol: string;
        name: string;
        chain: string;
        usd: number;
        change24h: number;
      }>;
      source: string;
      frontendLog?: string;
      frontendAbsolutePath?: string;
      frontendLogsRoot?: string;
      persisted?: boolean;
      fetchError?: string | null;
    }>("/api/prices", loggerApiBase()),
  logs: (kind: "prices" | "errors" = "prices") =>
    get<{
      kind: string;
      folder: string;
      absoluteFolder?: string;
      logsRoot?: string;
      files: Array<{
        name: string;
        kind: string;
        relativePath: string;
        absolutePath?: string;
        size: number;
        mtime: string;
      }>;
      source: string;
    }>(`/api/logs?kind=${kind}`, loggerApiBase()),
  cexMarkets: () =>
    getOrMock<{ markets: Array<{ symbol: string; base: string; quote: string; venue: string }> }>(
      "/api/cex/markets",
      () => ({
        markets: [
          { symbol: "BTCUSDT", base: "BTC", quote: "USDT", venue: "poc-demo" },
          { symbol: "ETHUSDT", base: "ETH", quote: "USDT", venue: "poc-demo" },
          { symbol: "SOLUSDT", base: "SOL", quote: "USDT", venue: "poc-demo" },
        ],
      })
    ),
  cexTicker: (symbol = "BTCUSDT") =>
    getOrMock(`/api/cex/ticker?symbol=${encodeURIComponent(symbol)}`, () =>
      pocMock.cexTicker(symbol)
    ),
  cexDepth: (symbol = "BTCUSDT") =>
    getOrMock(`/api/cex/depth?symbol=${encodeURIComponent(symbol)}`, () => pocMock.cexDepth(symbol)),
  cexTrades: (symbol = "BTCUSDT") =>
    getOrMock(`/api/cex/trades?symbol=${encodeURIComponent(symbol)}`, () =>
      pocMock.cexTrades(symbol)
    ),
  dexPairs: (q = "ETH") =>
    getOrMock(`/api/dex/pairs?q=${encodeURIComponent(q)}`, () => pocMock.dexPairs(q)),
  dexTokens: () => getOrMock("/api/dex/tokens", () => pocMock.dexTokens()),
};

export function shorten(value: string, size = 4) {
  if (!value || value.length < 12) return value ?? "";
  return `${value.slice(0, 2 + size)}…${value.slice(-size)}`;
}

export function formatWei(value: string | number | bigint) {
  try {
    const wei = BigInt(value);
    const eth = Number(wei) / 1e18;
    if (eth === 0) return "0 ETH";
    if (eth < 0.0001) return `${wei.toString()} wei`;
    return `${eth.toFixed(4)} ETH`;
  } catch {
    return String(value);
  }
}

export async function copyText(value: string) {
  await navigator.clipboard.writeText(value);
}

export function getWsUrl() {
  if (typeof window !== "undefined" && window.__HIVE__?.wsUrl) {
    const base = window.__HIVE__.wsUrl.replace(/\/$/, "");
    return base.endsWith("/ws") ? base : `${base}/ws`;
  }
  if (typeof window !== "undefined" && window.__HIVE__?.upstreamBackend) {
    return `${window.__HIVE__.upstreamBackend.replace(/^http/, "ws").replace(/\/$/, "")}/ws`;
  }
  const api = getApiBase();
  if (api) return `${api.replace(/^http/, "ws")}/ws`;
  const proto = typeof window !== "undefined" && window.location.protocol === "https:" ? "wss" : "ws";
  const host = typeof window !== "undefined" ? window.location.host : "localhost:5173";
  return `${proto}://${host}/ws`;
}
