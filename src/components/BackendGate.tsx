import { ReactNode, useCallback, useEffect, useState } from "react";
import { checkBackendHealth, getApiBase } from "../lib/api";
import { BrandMark } from "./BrandMark";

type Props = { children: ReactNode };

/**
 * Do not mount the app until the backend is reachable.
 * If the API is down, only this error screen is shown.
 */
export function BackendGate({ children }: Props) {
  const [ready, setReady] = useState(false);
  const [checking, setChecking] = useState(true);

  const probe = useCallback(async () => {
    setChecking(true);
    const ok = await checkBackendHealth();
    setReady(ok);
    setChecking(false);
  }, []);

  useEffect(() => {
    void probe();
  }, [probe]);

  if (ready) return <>{children}</>;

  const target = window.__HIVE__?.upstreamBackend || getApiBase();

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-x-hidden bg-hive-bg px-4 text-hive-ink">
      <div className="pointer-events-none absolute inset-0 bg-grid opacity-60" />
      <div className="relative z-10 w-full max-w-md rounded-2xl border border-rose-500/30 bg-hive-panel/95 p-6 shadow-glass">
        <div className="flex items-center gap-3">
          <BrandMark className="h-10 w-10 shrink-0" />
          <div>
            <p className="font-display text-lg font-bold tracking-tight">hive network</p>
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-hive-muted">
              frontend blocked
            </p>
          </div>
        </div>
        <h1 className="mt-5 font-display text-2xl font-bold">Backend not connected</h1>
        <p className="mt-2 text-sm leading-relaxed text-hive-muted">
          {checking
            ? "Checking API…"
            : "The frontend will not open until the API server is running."}
        </p>
        {!checking && (
          <p className="mt-3 break-all font-mono text-[11px] text-rose-200/90">{target}</p>
        )}
        <button
          type="button"
          className="btn-primary mt-5"
          disabled={checking}
          onClick={() => void probe()}
        >
          {checking ? "Checking…" : "Retry"}
        </button>
      </div>
    </div>
  );
}
