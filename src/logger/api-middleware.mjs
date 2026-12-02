/**
 * Frontend store for price logs.
 * Backend forms filename + path + content (/api/prices?persist=false).
 * This layer only writes that payload under dapp/frontend/logs.
 */
import path from "node:path";
import {
  LOGS_ROOT,
  listLogFiles,
  writeErrorLog,
  writePriceLog,
} from "./local-logger.mjs";

const PRICES_TIMEOUT_MS = 15000;

function sendJson(res, status, body) {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
    "Access-Control-Allow-Origin": "*",
  });
  res.end(payload);
}

/**
 * Ask backend for name/path/content (no backend disk write), then store on frontend.
 */
async function handlePrices(backend, res) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), PRICES_TIMEOUT_MS);

  try {
    const upstream = await fetch(`${backend}/api/prices?persist=false`, {
      headers: { Accept: "application/json" },
      signal: controller.signal,
      cache: "no-store",
    });

    if (!upstream.ok) {
      const saved = writeErrorLog("Backend /api/prices returned error", {
        status: upstream.status,
        backend,
      });
      sendJson(res, 502, {
        error: `Backend error (${upstream.status})`,
        errorLog: saved.relativePath,
      });
      return;
    }

    const data = await upstream.json();

    // Backend must author these — do not invent a different name on the frontend
    const filename =
      typeof data.filename === "string" && data.filename.length > 0
        ? data.filename
        : null;
    const relativePath =
      typeof data.relativePath === "string" && data.relativePath.length > 0
        ? data.relativePath
        : typeof data.frontendStorePath === "string"
          ? data.frontendStorePath
          : null;
    const content =
      typeof data.content === "string"
        ? data.content
        : JSON.stringify(data, null, 2);

    if (!filename) {
      sendJson(res, 502, {
        error: "Backend did not return a log filename",
      });
      return;
    }

    const saved = writePriceLog(filename, content);

    sendJson(res, 200, {
      ...data,
      filename,
      relativePath: relativePath || data.relativePath || `logs/prices/${filename}`,
      folder: data.folder || "logs/prices",
      path: relativePath || `logs/prices/${filename}`,
      content,
      // Frontend disk result
      savedTo: saved.relativePath,
      frontendLog: saved.relativePath,
      frontendAbsolutePath: saved.absolutePath,
      frontendLogsRoot: LOGS_ROOT,
      storeOn: "frontend",
      backendPersisted: false,
      persisted: true,
      namedBy: "backend",
    });
  } catch (err) {
    const aborted = err instanceof Error && err.name === "AbortError";
    const saved = writeErrorLog(
      aborted
        ? "Backend /api/prices timed out"
        : "Failed to reach backend /api/prices",
      {
        error: err instanceof Error ? err.message : String(err),
        backend,
        timeoutMs: PRICES_TIMEOUT_MS,
      }
    );
    sendJson(res, 503, {
      error: aborted
        ? `Backend timed out after ${PRICES_TIMEOUT_MS}ms`
        : "Cannot reach backend — start backend so it can form the log name/path",
      errorLog: saved.relativePath,
    });
  } finally {
    clearTimeout(timer);
  }
}

function handleLogs(req, res) {
  const url = new URL(req.url || "/", "http://localhost");
  const kind = url.searchParams.get("kind") === "errors" ? "errors" : "prices";
  sendJson(res, 200, {
    kind,
    folder: `logs/${kind}`,
    logsRoot: LOGS_ROOT,
    absoluteFolder: path.join(LOGS_ROOT, kind === "errors" ? "errors" : "prices"),
    files: listLogFiles(kind),
    source: "frontend-local",
    namedBy: "backend",
    backendPersisted: false,
  });
}

/**
 * @returns {boolean} true if request was handled
 */
export function tryHandleLoggerApi(req, res, backend) {
  const pathname = (req.url || "").split("?")[0];

  if (req.method === "GET" && pathname === "/api/prices") {
    void handlePrices(backend, res);
    return true;
  }

  if (req.method === "GET" && pathname === "/api/logs") {
    handleLogs(req, res);
    return true;
  }

  return false;
}
