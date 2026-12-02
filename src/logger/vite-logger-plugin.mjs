/**
 * Vite plugin: local price/error logger for /api/prices and /api/logs.
 * Other /api/* still go through Vite's proxy to the backend.
 */
import { ensureLogDirs, LOGS_ROOT } from "./local-logger.mjs";
import { tryHandleLoggerApi } from "./api-middleware.mjs";

export function hiveLocalLogger(backendUrl) {
  const backend = String(backendUrl || "").replace(/\/$/, "");

  function attach(server, mode) {
    ensureLogDirs();
    server.middlewares.use((req, res, next) => {
      if (tryHandleLoggerApi(req, res, backend)) return;
      next();
    });
    const port =
      mode === "preview"
        ? server.config.preview?.port || 4173
        : server.config.server?.port || 5173;
    console.log(`[dapp] http://127.0.0.1:${port} (${mode})`);
    console.log(`[dapp] backend ${backend}`);
    console.log(`[dapp] logs ${LOGS_ROOT}`);
  }

  return {
    name: "hive-local-logger",
    configureServer(server) {
      attach(server, "dev");
    },
    configurePreviewServer(server) {
      attach(server, "preview");
    },
  };
}
