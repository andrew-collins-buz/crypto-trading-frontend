import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../lib/api";

type Tab = "cex" | "dex";

export function Markets() {
  const [tab, setTab] = useState<Tab>("cex");
  const [symbol, setSymbol] = useState("BTCUSDT");
  const [dexQuery, setDexQuery] = useState("ETH");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [lastFetchedAt, setLastFetchedAt] = useState<string | null>(null);

  const [ticker, setTicker] = useState<Awaited<ReturnType<typeof api.cexTicker>>["ticker"] | null>(
    null
  );
  const [depth, setDepth] = useState<Awaited<ReturnType<typeof api.cexDepth>> | null>(null);
  const [trades, setTrades] = useState<Awaited<ReturnType<typeof api.cexTrades>>["trades"]>([]);
  const [pairs, setPairs] = useState<Awaited<ReturnType<typeof api.dexPairs>>["pairs"]>([]);

  const symbolRef = useRef(symbol);
  const dexQueryRef = useRef(dexQuery);
  symbolRef.current = symbol;
  dexQueryRef.current = dexQuery;

  const loadCex = useCallback(async (sym = symbolRef.current) => {
    setLoading(true);
    setError(null);
    try {
      const [t, d, tr] = await Promise.all([
        api.cexTicker(sym),
        api.cexDepth(sym),
        api.cexTrades(sym),
      ]);
      setTicker(t.ticker);
      setDepth(d);
      setTrades(tr.trades);
      setLastFetchedAt(new Date().toISOString());
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }, []);

  const loadDex = useCallback(async (q = dexQueryRef.current) => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.dexPairs(q);
      setPairs(data.pairs);
      setLastFetchedAt(new Date().toISOString());
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }, []);

  /** Inner CEX / DEX tabs only — market data (nav CEX / DEX still owns /api/prices). */
  const onTabClick = (id: Tab) => {
    setTab(id);
    if (id === "cex") void loadCex();
    else void loadDex();
  };

  const onSymbolClick = (s: string) => {
    setSymbol(s);
    symbolRef.current = s;
    void loadCex(s);
  };

  // PoC: load CEX tape once on enter so the page is not empty
  useEffect(() => {
    void loadCex();
  }, [loadCex]);

  const changePositive = (ticker?.priceChangePercent ?? 0) >= 0;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-5">
        <div className="min-w-0 max-w-2xl">
          <p className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-hive-yellow">
            <span className="h-2 w-2 rounded-[2px] bg-hive-yellow shadow-[0_0_12px_rgba(240,196,25,0.35)]" />
            Market intel
          </p>
          <h1 className="mt-2 font-display text-4xl font-bold tracking-[-0.035em]">CEX &amp; DEX</h1>
          <p className="mt-2 text-sm leading-relaxed text-hive-muted">
            PoC demo markets (fake tape when live CEX is blocked). Nav{" "}
            <span className="font-medium text-hive-ink/85">CEX / DEX</span> still snapshots
            `/api/prices` into local logs.
          </p>
        </div>

        <div className="flex flex-col items-stretch gap-2 sm:items-end">
          <div
            role="tablist"
            aria-label="Market views"
            className="inline-flex rounded-xl border border-hive-border bg-white/[0.03] p-1"
          >
            {(
              [
                ["cex", "CEX"],
                ["dex", "DEX"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={tab === id}
                className={[
                  "h-9 rounded-lg px-4 text-[13px] font-semibold transition",
                  tab === id
                    ? "bg-hive-yellow text-[#14110a] shadow-[0_4px_14px_rgba(242,183,5,0.2)]"
                    : "text-hive-muted hover:text-hive-ink",
                ].join(" ")}
                onClick={() => onTabClick(id)}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2 text-[11px] text-hive-muted">
            {loading ? (
              <span className="inline-flex items-center gap-1.5 text-hive-yellow/90">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-hive-yellow" />
                Fetching market data
              </span>
            ) : lastFetchedAt ? (
              <span>Updated {new Date(lastFetchedAt).toLocaleTimeString()}</span>
            ) : (
              <span>Select a view to load data</span>
            )}
          </div>
        </div>
      </header>

      {error && (
        <div className="panel border border-amber-500/30 px-4 py-3 text-sm text-amber-200">{error}</div>
      )}

      {tab === "cex" && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-hive-border bg-white/[0.02] p-1">
              {["BTCUSDT", "ETHUSDT", "SOLUSDT"].map((s) => (
                <button
                  key={s}
                  type="button"
                  className={[
                    "h-9 rounded-lg px-3.5 font-mono text-[12px] font-semibold transition",
                    symbol === s
                      ? "bg-white/[0.08] text-hive-ink"
                      : "text-hive-muted hover:text-hive-ink",
                  ].join(" ")}
                  onClick={() => onSymbolClick(s)}
                >
                  {s}
                </button>
              ))}
            </div>
            <button type="button" className="btn-ghost" onClick={() => void loadCex()}>
              Refresh
            </button>
          </div>

          {ticker ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  label: "Last",
                  value: `$${ticker.lastPrice.toLocaleString()}`,
                  tone: "text-hive-ink",
                },
                {
                  label: "24h",
                  value: `${ticker.priceChangePercent.toFixed(2)}%`,
                  tone: changePositive ? "text-emerald-300" : "text-rose-300",
                },
                {
                  label: "Bid / Ask",
                  value: `${ticker.bidPrice} / ${ticker.askPrice}`,
                  tone: "text-hive-ink",
                },
                {
                  label: "Volume",
                  value: ticker.volume.toLocaleString(undefined, { maximumFractionDigits: 2 }),
                  tone: "text-hive-ink",
                },
              ].map((item) => (
                <div key={item.label} className="panel p-4">
                  <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-hive-muted">
                    {item.label}
                  </p>
                  <p className={`mt-2 font-display text-xl font-bold tabular-nums ${item.tone}`}>
                    {item.value}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            !loading && (
              <div className="panel px-5 py-10 text-center text-sm text-hive-muted">
                Choose a pair or press Refresh to load the CEX tape.
              </div>
            )
          )}

          <div className="grid gap-4 lg:grid-cols-2">
            <div className="panel overflow-hidden">
              <div className="flex items-center justify-between border-b border-white/5 px-4 py-3">
                <h2 className="text-sm font-semibold">Order book</h2>
                <span className="text-[10px] uppercase tracking-[0.1em] text-hive-muted">
                  Top 10
                </span>
              </div>
              <div className="grid grid-cols-2 text-xs">
                <div className="border-r border-white/5 p-3">
                  <div className="mb-2 flex justify-between text-[10px] uppercase tracking-[0.08em] text-emerald-400/90">
                    <span>Bid</span>
                    <span>Size</span>
                  </div>
                  {(depth?.bids ?? []).slice(0, 10).map((l) => (
                    <div key={`b-${l.price}`} className="flex justify-between py-1 font-mono tabular-nums">
                      <span className="text-emerald-300">{l.price}</span>
                      <span className="text-hive-muted">{l.amount.toFixed(4)}</span>
                    </div>
                  ))}
                  {!depth?.bids?.length && !loading && (
                    <p className="py-6 text-center text-hive-muted">No bids</p>
                  )}
                </div>
                <div className="p-3">
                  <div className="mb-2 flex justify-between text-[10px] uppercase tracking-[0.08em] text-rose-400/90">
                    <span>Ask</span>
                    <span>Size</span>
                  </div>
                  {(depth?.asks ?? []).slice(0, 10).map((l) => (
                    <div key={`a-${l.price}`} className="flex justify-between py-1 font-mono tabular-nums">
                      <span className="text-rose-300">{l.price}</span>
                      <span className="text-hive-muted">{l.amount.toFixed(4)}</span>
                    </div>
                  ))}
                  {!depth?.asks?.length && !loading && (
                    <p className="py-6 text-center text-hive-muted">No asks</p>
                  )}
                </div>
              </div>
            </div>

            <div className="panel overflow-hidden">
              <div className="flex items-center justify-between border-b border-white/5 px-4 py-3">
                <h2 className="text-sm font-semibold">Recent trades</h2>
                <span className="text-[10px] uppercase tracking-[0.1em] text-hive-muted">Live tape</span>
              </div>
              <div className="max-h-[320px] overflow-auto p-3 text-xs font-mono">
                <div className="mb-2 grid grid-cols-3 gap-2 px-1 text-[10px] uppercase tracking-[0.08em] text-hive-muted">
                  <span>Price</span>
                  <span className="text-right">Qty</span>
                  <span className="text-right">Time</span>
                </div>
                {trades.map((t) => (
                  <div key={t.id} className="grid grid-cols-3 gap-2 py-1.5 tabular-nums">
                    <span className={t.side === "buy" ? "text-emerald-300" : "text-rose-300"}>
                      {t.price}
                    </span>
                    <span className="text-right text-hive-muted">{t.qty}</span>
                    <span className="text-right text-hive-muted/70">
                      {new Date(t.time).toLocaleTimeString()}
                    </span>
                  </div>
                ))}
                {!trades.length && !loading && (
                  <p className="py-8 text-center text-hive-muted">No trades yet</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === "dex" && (
        <div className="space-y-5">
          <form
            className="panel flex flex-wrap items-center gap-2 p-3"
            onSubmit={(e) => {
              e.preventDefault();
              void loadDex(dexQuery);
            }}
          >
            <input
              value={dexQuery}
              onChange={(e) => setDexQuery(e.target.value)}
              placeholder="Search token (ETH, PEPE…)"
              className="h-10 min-w-[200px] flex-1 rounded-xl border border-hive-border bg-black/20 px-4 text-sm outline-none placeholder:text-hive-muted/70 focus:border-hive-yellow/40"
            />
            <button type="submit" className="btn-primary">
              Search DEX
            </button>
            <button type="button" className="btn-ghost" onClick={() => void loadDex()}>
              Refresh
            </button>
          </form>

          <div className="panel overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="border-b border-white/5 text-[10px] uppercase tracking-[0.1em] text-hive-muted">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Pair</th>
                    <th className="px-4 py-3 font-semibold">DEX</th>
                    <th className="px-4 py-3 font-semibold">Price USD</th>
                    <th className="px-4 py-3 font-semibold">Liq</th>
                    <th className="px-4 py-3 font-semibold">24h vol</th>
                    <th className="px-4 py-3 font-semibold">24h %</th>
                  </tr>
                </thead>
                <tbody>
                  {pairs.map((p, i) => (
                    <tr
                      key={`${p.pairAddress ?? i}-${p.dexId}`}
                      className="border-b border-white/[0.03] transition hover:bg-white/[0.02]"
                    >
                      <td className="px-4 py-3 font-semibold">
                        {p.url ? (
                          <a
                            href={p.url}
                            target="_blank"
                            rel="noreferrer"
                            className="hover:text-hive-yellow"
                          >
                            {p.base}/{p.quote}
                          </a>
                        ) : (
                          `${p.base}/${p.quote}`
                        )}
                      </td>
                      <td className="px-4 py-3 text-hive-muted">{p.dexId}</td>
                      <td className="px-4 py-3 font-mono tabular-nums">
                        ${p.priceUsd < 1 ? p.priceUsd.toPrecision(4) : p.priceUsd.toLocaleString()}
                      </td>
                      <td className="px-4 py-3 tabular-nums text-hive-muted">
                        ${Math.round(p.liquidityUsd).toLocaleString()}
                      </td>
                      <td className="px-4 py-3 tabular-nums text-hive-muted">
                        ${Math.round(p.volume24h).toLocaleString()}
                      </td>
                      <td
                        className={`px-4 py-3 font-mono tabular-nums ${
                          p.priceChange24h >= 0 ? "text-emerald-300" : "text-rose-300"
                        }`}
                      >
                        {p.priceChange24h.toFixed(2)}%
                      </td>
                    </tr>
                  ))}
                  {!pairs.length && !loading && (
                    <tr>
                      <td colSpan={6} className="px-4 py-12 text-center text-hive-muted">
                        No Ethereum pairs found for this query
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
