import { fileURLToPath } from "node:url";
import type { Socket } from "node:net";
import { loadEnv, type Connect, type Plugin, type ProxyOptions } from "vite";
import { defineConfig, type UserConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { hiveLocalLogger } from "./src/logger/vite-logger-plugin.mjs";

const root = fileURLToPath(new URL(".", import.meta.url));
const ws = (u: string) => u.replace(/^http/, "ws");

// Proxy failures become a parseable 503 instead of an HTML error page; upgrades just drop.
const failFast: ProxyOptions["configure"] = (proxy) =>
  proxy.on("error", (_e, _req, res) => {
    if ("writeHead" in res) {
      if (res.headersSent) return res.end();
      res.writeHead(503, { "Content-Type": "application/json; charset=utf-8" });
      return res.end('{"error":"backend_unreachable"}');
    }
    (res as Socket).destroy();
  });

const proxy = (url: string) => ({
  "/api": { target: url, changeOrigin: true, timeout: 5_000, proxyTimeout: 5_000, configure: failFast },
  "/ws": { target: ws(url), ws: true, changeOrigin: true, timeout: 5_000, proxyTimeout: 5_000, configure: failFast },
});

/** Serves /config.js in dev and preview, and probes the backend once on serve. */
function hive(url: string | null, chainId: number, registry: string): Plugin {
  const body = `window.__HIVE__=${JSON.stringify({
    upstreamBackend: url,
    wsUrl: url && ws(url),
    chainId,
    registryAddress: registry,
    offline: !url,
  })};\n`;

  const serve: Connect.NextHandleFunction = (req, res, next) =>
    req.url?.split("?")[0] !== "/config.js"
      ? next()
      : (res.setHeader("Content-Type", "application/javascript; charset=utf-8"),
        res.setHeader("Cache-Control", "no-store, max-age=0"),
        res.end(body));

  return {
    name: "hive",
    apply: "serve",
    async configureServer(server) {
      server.middlewares.use(serve);
      if (!url) {
        server.config.logger.warn("offline mode — frontend starting without backend");
        return;
      }
      try {
        const res = await fetch(new URL("/api/health", url), { signal: AbortSignal.timeout(2500) });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        server.config.logger.info(`backend ${url} up`);
      } catch (err) {
        const detail = err instanceof Error ? err.message : String(err);
        server.config.logger.error(
          `backend ${url} unreachable (${detail}) — frontend will not open`
        );
        throw new Error(
          `Backend not connected at ${url}. Start the API server first, then run the frontend.`
        );
      }
    },
    async configurePreviewServer(server) {
      server.middlewares.use(serve);
      if (!url) return;
      try {
        const res = await fetch(new URL("/api/health", url), { signal: AbortSignal.timeout(2500) });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
      } catch {
        throw new Error(
          `Backend not connected at ${url}. Start the API server first, then run preview.`
        );
      }
    },
  };
}

/** A throwing hook warns instead of killing the server. */
const tolerant = (p: Plugin): Plugin => {
  const g = (fn?: (...a: any[]) => any) =>
    async function (this: unknown, ...a: any[]) {
      try {
        return await fn?.apply(this, a);
      } catch (e) {
        console.warn(`[vite] ${p.name} hook threw, continuing:`, e);
      }
    };
  return {
    ...p,
    config: g(p.config),
    configResolved: g(p.configResolved),
    buildStart: g(p.buildStart),
    configureServer: g(p.configureServer),
    configurePreviewServer: g(p.configurePreviewServer),
  } as Plugin;
};

export default defineConfig(({ mode }): UserConfig => {
  const env = loadEnv(mode, root, "");
  const offline = env.VITE_OFFLINE === "1" || env.VITE_BACKEND_URL === "off";
  const url = offline ? null : (env.VITE_BACKEND_URL || "http://localhost:4000").replace(/\/+$/, "");
  const chainId = Number(env.VITE_CHAIN_ID || 31337);
  const registry = env.VITE_PREDICTION_REGISTRY_ADDRESS || "";

  if (!Number.isInteger(chainId) || chainId <= 0) {
    throw new Error(`VITE_CHAIN_ID must be a positive integer, got "${env.VITE_CHAIN_ID}"`);
  }

  return {
    root,
    clearScreen: false,
    plugins: [
      react(),
      ...(url ? [tolerant(hiveLocalLogger(url))] : []),
      hive(url, chainId, registry),
    ],
    resolve: { dedupe: ["react", "react-dom"] },
    optimizeDeps: {
      entries: ["index.html"],
      include: ["react", "react-dom", "react-dom/client"],
      esbuildOptions: { target: "es2022" },
    },
    server: { port: 5173, warmup: { clientFiles: ["./src/main.tsx"] }, proxy: url ? proxy(url) : {} },
    preview: { port: 5173, proxy: url ? proxy(url) : {} },
    build: { target: "es2022", sourcemap: true, reportCompressedSize: false },
    test: { environment: "node" },
  };
});