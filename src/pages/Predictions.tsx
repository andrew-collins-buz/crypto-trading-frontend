import { useEffect, useState } from "react";
import { api, shorten } from "../lib/api";

type Prediction = {
  prediction_id: string;
  wallet_address: string;
  model_version: string;
  metadata_hash: string;
  tx_hash: string | null;
  note: string | null;
  phase: number;
  created_at: string;
};

export function Predictions() {
  const [rows, setRows] = useState<Prediction[]>([]);
  const [disclaimer, setDisclaimer] = useState("");
  const [walletInput, setWalletInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    api
      .predictions()
      .then((r) => {
        setRows(r.predictions as Prediction[]);
        setDisclaimer(r.disclaimer);
      })
      .catch((err) => setError(err instanceof Error ? err.message : String(err)));
  };

  useEffect(() => {
    load();
  }, []);

  const submitDemo = async () => {
    setBusy(true);
    setMessage(null);
    setError(null);
    try {
      await api.submitDemoPrediction(walletInput.trim());
      setMessage("Demo prediction hash recorded on-chain (not ML).");
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-semibold">AI prediction history</h1>
        <p className="mt-2 text-sm text-hive-muted">{disclaimer}</p>
      </div>

      <div className="panel flex flex-wrap items-end gap-3 p-4">
        <label className="flex min-w-[280px] flex-1 flex-col gap-1 text-xs text-hive-muted">
          Wallet for demo verification hash
          <input
            className="rounded-xl border border-hive-border bg-black/30 px-3 py-2 font-mono text-sm text-white outline-none focus:border-hive-yellow/50"
            placeholder="0x…"
            value={walletInput}
            onChange={(e) => setWalletInput(e.target.value)}
          />
        </label>
        <button
          type="button"
          className="btn-primary"
          disabled={busy || walletInput.length < 42}
          onClick={() => void submitDemo()}
        >
          {busy ? "Submitting…" : "Record demo hash"}
        </button>
      </div>

      {message ? <p className="text-sm text-emerald-300">{message}</p> : null}
      {error ? <p className="text-sm text-amber-300">{error}</p> : null}

      <div className="panel overflow-x-auto">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="border-b border-hive-border text-xs uppercase tracking-wider text-hive-muted">
            <tr>
              <th className="px-4 py-3">Prediction ID</th>
              <th className="px-4 py-3">Wallet</th>
              <th className="px-4 py-3">Model</th>
              <th className="px-4 py-3">Tx</th>
              <th className="px-4 py-3">Note</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.prediction_id} className="border-b border-hive-border/50">
                <td className="px-4 py-3 font-mono text-xs">{shorten(row.prediction_id, 8)}</td>
                <td className="px-4 py-3 font-mono text-xs">{shorten(row.wallet_address)}</td>
                <td className="px-4 py-3">{row.model_version}</td>
                <td className="px-4 py-3 font-mono text-xs">
                  {row.tx_hash ? shorten(row.tx_hash, 6) : "—"}
                </td>
                <td className="px-4 py-3 text-xs text-hive-muted">{row.note ?? "—"}</td>
              </tr>
            ))}
            {rows.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-hive-muted">
                  No verification records yet.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
