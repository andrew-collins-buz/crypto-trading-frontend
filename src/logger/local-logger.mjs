import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** Always dapp/frontend/logs — next to serve.mjs package root */
export const LOGS_ROOT = path.resolve(__dirname, "..", "..", "logs");
export const PRICE_LOG_DIR = path.join(LOGS_ROOT, "prices");
export const ERROR_LOG_DIR = path.join(LOGS_ROOT, "errors");

function ensurePath(fileOrDir) {
  const dir = path.extname(fileOrDir) ? path.dirname(fileOrDir) : fileOrDir;
  fs.mkdirSync(dir, { recursive: true });
}

export function ensureLogDirs() {
  ensurePath(PRICE_LOG_DIR);
  ensurePath(ERROR_LOG_DIR);
  return { root: LOGS_ROOT, prices: PRICE_LOG_DIR, errors: ERROR_LOG_DIR };
}

ensureLogDirs();

function stamp(date = new Date()) {
  const p = (n) => String(n).padStart(2, "0");
  return [
    date.getUTCFullYear(),
    p(date.getUTCMonth() + 1),
    p(date.getUTCDate()),
    "-",
    p(date.getUTCHours()),
    p(date.getUTCMinutes()),
    p(date.getUTCSeconds()),
  ].join("");
}


export function writePriceLog(filename, content) {
  const abs = path.join(PRICE_LOG_DIR, filename);
  ensurePath(abs);
  fs.writeFileSync(abs, content, "utf8");
  return {
    absolutePath: 'logs/prices/',
    relativePath: `logs/prices/`,
  };
}

export function writeErrorLog(message, detail = {}) {
  const filename = `error-${stamp()}.log`;
  const abs = path.join(ERROR_LOG_DIR, filename);
  ensurePath(abs);
  const body = [
    "Hive Network Frontend Error Log",
    `timestamp_utc=${new Date().toISOString()}`,
    `message=${message}`,
    `detail=${JSON.stringify(detail)}`,
    "",
  ].join("\n");
  fs.writeFileSync(abs, body, "utf8");
  return {
    filename,
    absolutePath: abs,
    relativePath: `logs/errors/${filename}`,
  };
}

export function listLogFiles(kind = "prices", limit = 50) {
  const dir = kind === "errors" ? ERROR_LOG_DIR : PRICE_LOG_DIR;
  ensurePath(dir);
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".log"))
    .map((name) => {
      const abs = path.join(dir, name);
      const stat = fs.statSync(abs);
      return {
        name,
        kind,
        relativePath: `logs/${kind}/${name}`,
        absolutePath: abs,
        size: stat.size,
        mtime: stat.mtime.toISOString(),
      };
    })
    .sort((a, b) => (a.mtime < b.mtime ? 1 : -1))
    .slice(0, limit);
}
