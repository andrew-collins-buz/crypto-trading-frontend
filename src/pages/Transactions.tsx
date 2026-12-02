import { useEffect, useState } from "react";
import { api, formatWei, shorten } from "../lib/api";

type Tx = {
  hash: string;
  from_address: string;
  to_address: string | null;
  value_wei: string;
  block_number: string;
  status?: number | null;
};

export function Transactions() {
  const [txs, setTxs] = useState<Tx[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .transactions()
      .then((r) => setTxs(r.transactions as Tx[]))
      .catch((err) => setError(err instanceof Error ? err.message : String(err)));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-semibold">Suspicious transaction monitoring</h1>
        <p className="mt-2 text-sm text-hive-muted">
          Phase 0 lists indexed chain activity. Anomaly flags require Phase 1 ML.
        </p>
      </div>

      {error ? <p className="text-amber-300">{error}</p> : null}

      <div className="panel overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="border-b border-hive-border text-xs uppercase tracking-wider text-hive-muted">
            <tr>
              <th className="px-4 py-3">Hash</th>
              <th className="px-4 py-3">From</th>
              <th className="px-4 py-3">To</th>
              <th className="px-4 py-3">Value</th>
              <th className="px-4 py-3">Block</th>
            </tr>
          </thead>
          <tbody>
            {txs.map((tx) => (
              <tr key={tx.hash} className="border-b border-hive-border/60 hover:bg-white/[0.02]">
                <td className="px-4 py-3 font-mono text-xs">{shorten(tx.hash, 8)}</td>
                <td className="px-4 py-3 font-mono text-xs">{shorten(tx.from_address)}</td>
                <td className="px-4 py-3 font-mono text-xs">
                  {tx.to_address ? shorten(tx.to_address) : "—"}
                </td>
                <td className="px-4 py-3">{formatWei(tx.value_wei)}</td>
                <td className="px-4 py-3">{tx.block_number}</td>
              </tr>
            ))}
            {txs.length === 0 && !error ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-hive-muted">
                  No transactions indexed yet.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
