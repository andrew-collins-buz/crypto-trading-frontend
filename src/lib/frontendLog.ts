/** Store price snapshot under dapp/frontend/logs/prices via same-origin /api/prices */

export type FrontendPriceLog = {
  filename: string;
  relativePath?: string;
  folder?: string;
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
  fetchError?: string | null;
};

export async function captureFrontendLog(): Promise<FrontendPriceLog> {
  const res = await fetch("/api/prices", {
    headers: { Accept: "application/json" },
    cache: "no-store",
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(
      (body as { error?: string }).error ?? `Frontend log failed: ${res.status}`
    );
  }
  return (await res.json()) as FrontendPriceLog;
}
