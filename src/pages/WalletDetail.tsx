import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api, formatWei, shorten } from "../lib/api";

export function WalletDetail() {
  const { address = "" } = useParams();
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!address) return;
    api
      .wallet(address)
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : String(err)));
  }, [address]);

  const wallet = data?.wallet as
    | {
        address: string;
        tx_count: number;
        total_value_wei: string;
        first_seen_block: number;
        last_seen_block: number;
      }
    | undefined;

  const txs = (data?.transactions as Array<Record<string, string>> | undefined) ?? [];
  const risk = data?.riskAssessment as { message?: string } | undefined;

  return (
    <div className="space-y-6">
      <Link to="/" className="text-xs text-hive-yellow">
        ← Agent Hub
      </Link>
      <div>
        <h1 className="font-display text-3xl font-semibold">Wallet profile</h1>
        <p className="mt-2 font-mono text-sm text-hive-muted">{address}</p>
      </div>

      {error ? <p className="text-amber-300">{error}</p> : null}

      {wallet ? (
        <div className="grid gap-4 md:grid-cols-3">
          <div className="panel p-5">
            <p className="text-xs text-hive-muted">Transactions</p>
            <p className="mt-2 font-display text-3xl">{wallet.tx_count}</p>
          </div>
          <div className="panel p-5">
            <p className="text-xs text-hive-muted">Volume (sent observed)</p>
            <p className="mt-2 font-display text-xl">{formatWei(wallet.total_value_wei)}</p>
          </div>
          <div className="panel p-5">
            <p className="text-xs text-hive-muted">Block range</p>
            <p className="mt-2 font-display text-xl">
              {wallet.first_seen_block} → {wallet.last_seen_block}
            </p>
          </div>
        </div>
      ) : null}

      <div className="panel border-dashed p-5">
        <h2 className="font-display text-lg">Risk assessment</h2>
        <p className="mt-2 text-sm text-hive-muted">{risk?.message}</p>
        <p className="mt-1 text-xs uppercase tracking-wider text-hive-yellow/80">
          Phase 1 AI/ML
        </p>
      </div>

      <div className="panel overflow-x-auto">
        <h2 className="border-b border-hive-border px-4 py-3 font-display">Transaction history</h2>
        <table className="w-full text-left text-sm">
          <thead className="text-xs text-hive-muted">
            <tr>
              <th className="px-4 py-2">Hash</th>
              <th className="px-4 py-2">Direction</th>
              <th className="px-4 py-2">Value</th>
            </tr>
          </thead>
          <tbody>
            {txs.map((tx) => {
              const outgoing = tx.from_address === address.toLowerCase();
              return (
                <tr key={tx.hash} className="border-t border-hive-border/50">
                  <td className="px-4 py-2 font-mono text-xs">{shorten(tx.hash, 8)}</td>
                  <td className="px-4 py-2 text-xs">{outgoing ? "out" : "in"}</td>
                  <td className="px-4 py-2">{formatWei(tx.value_wei)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
