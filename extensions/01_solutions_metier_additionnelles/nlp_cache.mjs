import crypto from "node:crypto";
import fs from "node:fs";
import { parseShipmentIntake } from "../../poc/intake-parser.mjs";

const DEFAULT_CACHE_PATH = new URL("./nlp_cache.store.json", import.meta.url);

function normalizeForCache(text) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\d{4}-\d{2}-\d{2}/g, "<date>")
    .replace(/\d+[,.]?\d*\s*(t|tonne|tonnes)/g, "<tonnage>")
    .replace(/\s+/g, " ")
    .trim();
}

export function buildCacheKey(text) {
  return crypto.createHash("sha256").update(normalizeForCache(text)).digest("hex");
}

export function readCache(cachePath = DEFAULT_CACHE_PATH) {
  if (!fs.existsSync(cachePath)) {
    return {};
  }

  return JSON.parse(fs.readFileSync(cachePath, "utf8"));
}

export function writeCache(cache, cachePath = DEFAULT_CACHE_PATH) {
  fs.writeFileSync(cachePath, JSON.stringify(cache, null, 2), "utf8");
}

export function parseWithNlpCache(rawText, options = {}) {
  const cachePath = options.cachePath ?? DEFAULT_CACHE_PATH;
  const cache = readCache(cachePath);
  const key = buildCacheKey(rawText);

  if (cache[key]) {
    return {
      ...cache[key],
      cache: { hit: true, key }
    };
  }

  const parsed = parseShipmentIntake(rawText);
  cache[key] = {
    ...parsed,
    cachedAt: new Date().toISOString()
  };
  writeCache(cache, cachePath);

  return {
    ...parsed,
    cache: { hit: false, key }
  };
}

