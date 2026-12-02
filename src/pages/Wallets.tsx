import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, copyText, formatWei, shorten, type WalletRow } from "../lib/api";

export function Wallets() {
  const [wallets, setWallets] = useState<WalletRow[]>([]);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .wallets(50)
      .then((r) => {
        setWallets(r.wallets);
        setNote(r.note);
      })
      .catch((err) => setError(err instanceof Error ? err.message : String(err)));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-[0.2em] text-hive-yellow/80">Directory</p>
        <h1 className="mt-1 font-display text-3xl font-semibold">Wallet intelligence</h1>
        <p className="mt-2 text-sm text-hive-muted">{note}</p>
      </div>
      {error ? <p className="text-amber-300">{error}</p> : null}
      <div className="panel overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-xs uppercase tracking-wider text-hive-muted">
            <tr>
              <th className="px-4 py-3">Wallet</th>
              <th className="px-4 py-3">Txs</th>
              <th className="px-4 py-3">Volume</th>
              <th className="px-4 py-3">Blocks</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {wallets.map((w) => (
              <tr key={w.address} className="border-t border-hive-border/60">
                <td className="px-4 py-3 font-mono text-xs">
                  {shorten(w.address, 8)}{" "}
                  <button
                    type="button"
                    className="text-hive-muted hover:text-hive-yellow"
                    onClick={() => void copyText(w.address)}
                  >
                    copy
                  </button>
                </td>
                <td className="px-4 py-3">{w.tx_count}</td>
                <td className="px-4 py-3">{formatWei(w.total_value_wei)}</td>
                <td className="px-4 py-3 text-xs text-hive-muted">
                  {w.first_seen_block} → {w.last_seen_block}
                </td>
                <td className="px-4 py-3">
                  <Link className="text-xs text-hive-yellow" to={`/wallets/${w.address}`}>
                    Profile →
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
