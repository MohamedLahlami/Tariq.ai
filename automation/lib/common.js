const fs = require("node:fs/promises");
const path = require("node:path");

const automationRoot = path.resolve(__dirname, "..");
const paths = {
  root: automationRoot,
  config: path.join(automationRoot, "automation_config.json"),
  inbox: path.join(automationRoot, "inbox"),
  queue: path.join(automationRoot, "queue"),
  podInbox: path.join(automationRoot, "pod_inbox"),
  processed: path.join(automationRoot, "processed"),
  logs: path.join(automationRoot, "logs"),
  metrics: path.join(automationRoot, "logs", "metrics.jsonl"),
  events: path.join(automationRoot, "logs", "events.jsonl"),
};

const defaultConfig = {
  POLL_INTERVAL_SEC: 30,
  CORRIDOR_PILOT: ["Casablanca", "Agadir"],
  CONFIDENCE_THRESHOLD_AUTO: 0.8,
  CONFIDENCE_THRESHOLD_SUGGEST: 0.6,
  OCR_ENGINE: "tesseract",
  NOTIFY_AUTO: false,
  LOG_LEVEL: "info",
  POC_API_BASE: "http://127.0.0.1:8012",
};

async function ensureDir(dirPath) {
  await fs.mkdir(dirPath, { recursive: true });
}

async function ensureAutomationDirs() {
  await Promise.all([
    ensureDir(paths.inbox),
    ensureDir(paths.queue),
    ensureDir(paths.podInbox),
    ensureDir(paths.processed),
    ensureDir(paths.logs),
  ]);
}

async function readJson(filePath, fallback = null) {
  try {
    return JSON.parse(await fs.readFile(filePath, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT" && fallback !== null) {
      return fallback;
    }
    throw error;
  }
}

async function writeJsonAtomic(filePath, payload) {
  await ensureDir(path.dirname(filePath));
  const tempPath = `${filePath}.${Date.now()}.tmp`;
  await fs.writeFile(tempPath, `${JSON.stringify(payload, null, 2)}\n`, "utf8");
  await fs.rename(tempPath, filePath);
}

async function appendJsonLine(filePath, payload) {
  await ensureDir(path.dirname(filePath));
  await fs.appendFile(filePath, `${JSON.stringify(payload)}\n`, "utf8");
}

async function moveFileSafe(source, destinationDir) {
  await ensureDir(destinationDir);
  const target = path.join(destinationDir, path.basename(source));
  try {
    await fs.rename(source, target);
    return target;
  } catch (error) {
    if (error.code !== "EXDEV") {
      throw error;
    }
    await fs.copyFile(source, target);
    await fs.unlink(source);
    return target;
  }
}

async function listFiles(dirPath, extensions = null) {
  await ensureDir(dirPath);
  const entries = await fs.readdir(dirPath, { withFileTypes: true });
  return entries
    .filter((entry) => entry.isFile())
    .map((entry) => path.join(dirPath, entry.name))
    .filter((filePath) => {
      if (!extensions) {
        return true;
      }
      return extensions.includes(path.extname(filePath).toLowerCase());
    })
    .sort();
}

function makeRequestId(filePath) {
  const base = path.basename(filePath, path.extname(filePath));
  return `${base.replace(/[^a-z0-9_-]+/gi, "_")}-${Date.now()}`;
}

function averageConfidence(confidenceByField = {}) {
  const values = Object.values(confidenceByField)
    .map(Number)
    .filter((value) => Number.isFinite(value));
  if (!values.length) {
    return 0;
  }
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function withRetry(label, task, onPermanentFailure) {
  let lastError;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      return await task(attempt);
    } catch (error) {
      lastError = error;
      await appendJsonLine(paths.events, {
        at: new Date().toISOString(),
        level: attempt === 3 ? "error" : "warn",
        label,
        attempt,
        message: error.message,
      });
      if (attempt < 3) {
        await delay(2 ** (attempt - 1) * 1000);
      }
    }
  }

  if (onPermanentFailure) {
    await onPermanentFailure(lastError);
  }
  throw lastError;
}

async function loadConfig() {
  const userConfig = await readJson(paths.config, {});
  return { ...defaultConfig, ...userConfig };
}

module.exports = {
  appendJsonLine,
  averageConfidence,
  delay,
  ensureAutomationDirs,
  ensureDir,
  listFiles,
  loadConfig,
  makeRequestId,
  moveFileSafe,
  paths,
  readJson,
  withRetry,
  writeJsonAtomic,
};
