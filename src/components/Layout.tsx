import { FormEvent, useEffect, useMemo, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useWallet } from "../hooks/useWallet";
import { useRealtime } from "../hooks/useRealtime";
import { shorten } from "../lib/api";
import { captureFrontendLog } from "../lib/frontendLog";
import { BrandMark } from "./BrandMark";

const TAB_TITLES: Record<string, string> = {
  "/": "Agent Hub",
  "/transactions": "Tx Monitor",
  "/wallets": "Wallets",
  "/markets": "CEX / DEX",
  "/predictions": "Predictions",
};

const nav = [
  { to: "/", label: "Agent Hub", kicker: "Intel", end: true },
  { to: "/markets", label: "CEX / DEX", kicker: "Markets", end: false },
  { to: "/wallets", label: "Watchlist", kicker: "Wallets", end: false },
  { to: "/transactions", label: "Tx monitor", kicker: "Flow", end: false },
];

export function Layout() {
  const { address, connect, connecting, error } = useWallet();
  const { connected, lastEvent } = useRealtime();
  const navigate = useNavigate();
  const location = useLocation();
  const [query, setQuery] = useState("");

  useEffect(() => {
    const base = location.pathname.startsWith("/wallets/")
      ? "Wallet"
      : TAB_TITLES[location.pathname] ?? "Hive Network";
    document.title =
      location.pathname === "/" ? "Hive Network — Agent Hub" : `${base} · Hive Network`;
  }, [location.pathname]);

  const liveLabel = useMemo(() => {
    if (!connected) return "Offline";
    return lastEvent ? `Live · ${lastEvent}` : "Live · connected";
  }, [connected, lastEvent]);

  const onSearch = (e: FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    if (q.startsWith("0x") && q.length >= 42) {
      navigate(`/wallets/${q}`);
      return;
    }
    navigate(`/transactions?q=${encodeURIComponent(q)}`);
  };

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-hive-bg text-hive-ink">
      <div className="pointer-events-none absolute inset-0 bg-grid opacity-60" />

      <header className="relative z-20 border-b border-hive-border/80 bg-hive-bg/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-4 px-4 py-3.5 md:px-6">
          <NavLink
            to="/"
            end
            aria-label="Hive Network home"
            className="flex shrink-0 items-center gap-2.5 rounded-xl px-1 py-1 transition hover:bg-white/[0.03]"
          >
            <BrandMark className="h-9 w-9 shrink-0" />
            <span className="leading-tight">
              <span className="block font-display text-[15px] font-bold tracking-tight">
                hive network
              </span>
              <span className="block text-[9px] font-semibold uppercase tracking-[0.12em] text-hive-muted">
                intelligence
              </span>
            </span>
          </NavLink>

          <div className="flex flex-wrap items-center justify-end gap-2">
            <form onSubmit={onSearch} className="relative hidden sm:block">
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search wallets or txs…"
                className="h-10 w-[200px] rounded-xl border border-hive-border bg-white/[0.03] px-4 text-[13px] outline-none placeholder:text-hive-muted/80 focus:border-hive-yellow/40 md:w-[240px]"
              />
            </form>
            <span
              className={[
                "hidden h-9 items-center gap-2 rounded-xl border px-3 text-xs font-semibold md:inline-flex",
                connected
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                  : "border-hive-border text-hive-muted",
              ].join(" ")}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${connected ? "bg-emerald-400" : "bg-hive-muted"}`}
              />
              {liveLabel}
            </span>
            <button
              type="button"
              className="btn-primary"
              onClick={() => void connect()}
              disabled={connecting}
              title={error ?? undefined}
            >
              {address ? shorten(address) : connecting ? "Connecting…" : "Connect wallet"}
            </button>
          </div>
        </div>
      </header>

      <div className="relative z-10 mx-auto w-full max-w-[1400px] px-4 py-5 md:px-6 md:py-6">
        {(error || !connected) && (
          <div className="mb-4 rounded-xl border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-xs text-amber-100/90">
            {error || "Demo tape active — MetaMask optional until you need on-chain actions."}
          </div>
        )}

        <div className="mb-5">
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-hive-muted">
            Workspace
          </p>
          <div
            role="tablist"
            aria-label="Primary workspace"
            className="mt-2 flex flex-wrap gap-1 rounded-2xl border border-hive-border bg-[#161a22] p-1.5"
          >
            {nav.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                role="tab"
                onClick={() => {
                  if (item.to === "/markets") {
                    void captureFrontendLog().catch(() => {});
                  }
                }}
                className={({ isActive }) =>
                  [
                    "min-w-[110px] rounded-xl px-3.5 py-2.5 text-left transition",
                    isActive
                      ? "bg-hive-yellow text-[#14110a] shadow-[0_8px_20px_rgba(242,183,5,0.22)]"
                      : "text-hive-ink/70 hover:bg-white/[0.04] hover:text-hive-ink",
                  ].join(" ")
                }
              >
                {({ isActive }) => (
                  <>
                    <span
                      className={[
                        "block text-[9px] font-bold uppercase tracking-[0.14em]",
                        isActive ? "text-[#14110a]/70" : "text-hive-muted",
                      ].join(" ")}
                    >
                      {item.kicker}
                    </span>
                    <span className="mt-0.5 block text-[13px] font-semibold leading-none">
                      {item.label}
                    </span>
                  </>
                )}
              </NavLink>
            ))}
          </div>
        </div>

        <Outlet />
      </div>
    </div>
  );
}
