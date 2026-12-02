import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ThroughputChart } from "../components/ThroughputChart";
import { api, formatWei, shorten, type Overview, type WalletRow } from "../lib/api";

type PulseTicker = {
  symbol: string;
  lastPrice: number;
  priceChangePercent: number;
  bidPrice: number;
  askPrice: number;
  volume: number;
};

const PULSE_SYMBOLS = ["BTCUSDT", "ETHUSDT", "SOLUSDT"] as const;

function formatUsd(n: number) {
  if (n >= 1000) return n.toLocaleString(undefined, { maximumFractionDigits: 2 });
  return n.toLocaleString(undefined, { maximumFractionDigits: 4 });
}

export function Dashboard() {
  const [overview, setOverview] = useState<Overview | null>(null);
  const [wallets, setWallets] = useState<WalletRow[]>([]);
  const [series, setSeries] = useState<Array<{ block: number; txCount: number; volumeEth: number }>>(
    []
  );
  const [pulse, setPulse] = useState<PulseTicker[]>([]);
  const [metricsMsg, setMetricsMsg] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      setError(null);
      const [ov, w, m, analytics, ...tickers] = await Promise.all([
        api.overview(),
        api.wallets(20),
        api.modelMetrics(),
        api.analyticsBlocks(),
        ...PULSE_SYMBOLS.map((s) => api.cexTicker(s)),
      ]);
      setOverview(ov);
      setWallets(w.wallets);
      setMetricsMsg(m.message);
      setSeries(analytics.series);
      setPulse(tickers.map((t) => (t as { ticker: PulseTicker }).ticker));
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const sizePrints = useMemo(() => {
    const txs = overview?.recentTransactions ?? [];
    return [...txs]
      .sort((a, b) => {
        try {
          return Number(BigInt(b.value_wei) - BigInt(a.value_wei));
        } catch {
          return 0;
        }
      })
      .slice(0, 6);
  }, [overview?.recentTransactions]);

  if (loading) return <p className="text-hive-muted">Loading desk…</p>;

  if (error) {
    return (
      <div className="panel max-w-xl p-6">
        <h1 className="font-display text-2xl font-bold">Agent Hub</h1>
        <p className="mt-2 text-amber-300">{error}</p>
        <button type="button" className="btn-primary mt-4" onClick={() => void load()}>
          Retry
        </button>
      </div>
    );
  }

  const stats = overview?.stats;

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display text-3xl font-bold tracking-tight">Agent Hub</h1>
            <span className="rounded-md border border-hive-yellow/30 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-hive-yellow">
              PoC
            </span>
          </div>
          <p className="mt-1 text-sm text-hive-muted">
            Pulse → flow → watchlist → tape. ML risk scores in Phase 1.
          </p>
        </div>
        <button type="button" className="btn-ghost h-9 px-3 text-xs" onClick={() => void load()}>
          Refresh
        </button>
      </header>

      <section>
        <div className="mb-2 flex items-end justify-between">
          <h2 className="text-sm font-bold">Market pulse</h2>
          <Link to="/markets" className="text-[11px] font-bold text-hive-yellow">
            CEX / DEX →
          </Link>
        </div>
        <div className="grid gap-2 sm:grid-cols-3">
          {pulse.map((t) => {
            const up = t.priceChangePercent >= 0;
            const mid = (t.bidPrice + t.askPrice) / 2;
            const spreadBps = mid > 0 ? ((t.askPrice - t.bidPrice) / mid) * 10_000 : 0;
            return (
              <Link
                key={t.symbol}
                to="/markets"
                className="panel block px-4 py-3 transition hover:border-hive-yellow/40"
              >
                <div className="flex justify-between gap-2">
                  <span className="text-sm font-bold">{t.symbol.replace("USDT", "/USDT")}</span>
                  <span className={`text-[11px] font-bold tabular-nums ${up ? "text-emerald-300" : "text-rose-300"}`}>
                    {up ? "+" : ""}
                    {t.priceChangePercent.toFixed(2)}%
                  </span>
                </div>
                <p className="mt-1 font-display text-2xl font-bold tabular-nums">{formatUsd(t.lastPrice)}</p>
                <p className="mt-1 text-[10px] text-hive-muted">
                  Spread {spreadBps.toFixed(1)} bps · Vol {t.volume.toLocaleString()}
                </p>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Volume", value: `${(stats?.volumeEthApprox ?? 0).toFixed(2)} ETH` },
          { label: "Txs", value: String(stats?.transactionCount ?? 0) },
          { label: "Wallets", value: String(stats?.walletCount ?? 0) },
          {
            label: "Sync",
            value: String(stats?.lastIndexedBlock ?? "—"),
          },
        ].map((kpi) => (
          <div key={kpi.label} className="rounded-xl border border-hive-border px-4 py-3">
            <p className="text-[11px] text-hive-muted">{kpi.label}</p>
            <p className="mt-1 font-display text-xl font-bold tabular-nums">{kpi.value}</p>
          </div>
        ))}
      </section>

      <section className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        <div className="panel">
          <div className="border-b border-hive-border/70 px-4 py-3">
            <h2 className="text-sm font-bold">On-chain flow</h2>
            <p className="text-[11px] text-hive-muted">Tx count vs volume by block</p>
          </div>
          <div className="px-3 pb-3 pt-2">
            <ThroughputChart series={series} />
          </div>
        </div>

        <div className="panel">
          <div className="flex items-center justify-between border-b border-hive-border/70 px-4 py-3">
            <h2 className="text-sm font-bold">Size prints</h2>
            <Link to="/transactions" className="text-[11px] font-bold text-hive-yellow">
              Monitor →
            </Link>
          </div>
          <ul className="divide-y divide-hive-border/60">
            {sizePrints.map((tx) => (
              <li key={tx.hash} className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs">
                <div className="min-w-0">
                  <p className="font-mono">{shorten(tx.hash, 6)}</p>
                  <p className="mt-0.5 truncate text-[10px] text-hive-muted">
                    {shorten(tx.from_address, 4)} → {tx.to_address ? shorten(tx.to_address, 4) : "—"}
                  </p>
                </div>
                <span className="shrink-0 tabular-nums font-semibold text-hive-yellow">
                  {formatWei(tx.value_wei)}
                </span>
              </li>
            ))}
            {sizePrints.length === 0 ? (
              <li className="px-4 py-8 text-center text-sm text-hive-muted">No prints</li>
            ) : null}
          </ul>
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div className="panel overflow-x-auto">
          <div className="flex items-center justify-between border-b border-hive-border/70 px-4 py-3">
            <h2 className="text-sm font-bold">Watchlist</h2>
            <Link to="/wallets" className="text-[11px] font-bold text-hive-yellow">
              All →
            </Link>
          </div>
          <table className="w-full min-w-[420px] text-left text-sm">
            <thead className="text-[10px] uppercase tracking-wider text-hive-muted">
              <tr>
                <th className="px-4 py-2">Wallet</th>
                <th className="px-4 py-2">Txs</th>
                <th className="px-4 py-2">Volume</th>
              </tr>
            </thead>
            <tbody>
              {wallets.slice(0, 6).map((w) => (
                <tr key={w.address} className="border-t border-hive-border/50">
                  <td className="px-4 py-2.5">
                    <Link className="font-mono text-xs hover:text-hive-yellow" to={`/wallets/${w.address}`}>
                      {shorten(w.address, 5)}
                    </Link>
                  </td>
                  <td className="px-4 py-2.5 tabular-nums">{w.tx_count}</td>
                  <td className="px-4 py-2.5 text-xs text-hive-muted">{formatWei(w.total_value_wei)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="panel p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold">AI scoring</h2>
            <span className="text-[10px] font-bold uppercase text-hive-muted">Offline</span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-hive-muted">
            {metricsMsg || "Phase 1 will attach wallet risk scores. Use prints + watchlist for now."}
          </p>
          <Link to="/predictions" className="mt-4 inline-flex text-[11px] font-bold text-hive-yellow">
            Predictions →
          </Link>
        </div>
      </section>
    </div>
  );
}
