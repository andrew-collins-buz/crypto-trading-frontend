import { useCallback, useEffect, useState } from "react";
import { BrowserProvider } from "ethers";

const EXPECTED_CHAIN = Number(import.meta.env.VITE_CHAIN_ID ?? 31337);

export function useWallet() {
  const [address, setAddress] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(false);

  const refresh = useCallback(async () => {
    const eth = window.ethereum;
    if (!eth) return;
    const accounts = (await eth.request({ method: "eth_accounts" })) as string[];
    setAddress(accounts[0] ?? null);
  }, []);

  useEffect(() => {
    void refresh();
    const eth = window.ethereum;
    if (!eth?.on) return;
    const onAccounts = (accounts: string[]) => setAddress(accounts[0] ?? null);
    eth.on("accountsChanged", onAccounts);
    return () => {
      eth.removeListener?.("accountsChanged", onAccounts);
    };
  }, [refresh]);

  const connect = useCallback(async () => {
    setConnecting(true);
    setError(null);
    try {
      const eth = window.ethereum;
      if (!eth) {
        setError("MetaMask not found — optional for Phase 0");
        return;
      }
      const provider = new BrowserProvider(eth);
      const network = await provider.getNetwork();
      if (Number(network.chainId) !== EXPECTED_CHAIN) {
        setError(`Switch MetaMask to chain ${EXPECTED_CHAIN} (Hardhat)`);
      }
      const accounts = await provider.send("eth_requestAccounts", []);
      setAddress(accounts[0] ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setConnecting(false);
    }
  }, []);

  return { address, connect, connecting, error };
}

declare global {
  interface Window {
    ethereum?: {
      request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
      on?: (event: string, handler: (...args: never[]) => void) => void;
      removeListener?: (event: string, handler: (...args: never[]) => void) => void;
    };
  }
}
