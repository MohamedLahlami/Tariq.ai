const { createServer } = require("node:http");
const fs = require("node:fs/promises");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

const { appendJsonLine, ensureAutomationDirs, listFiles, loadConfig, paths, readJson } = require("./lib/common");
const { checkPocLink } = require("./lib/poc_client");
const ingest = require("./pipeline_ingest");
const matching = require("./pipeline_matching");
const pod = require("./pipeline_pod");
const notify = require("./pipeline_notify");

const PORT = Number.parseInt(process.env.AUTOMATION_PORT || "8020", 10);
const maxBodyBytes = 5 * 1024 * 1024;

const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".jsonl": "application/x-ndjson; charset=utf-8",
};

function sendJson(response, status, payload) {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  response.end(JSON.stringify(payload, null, 2));
}

async function readBody(request) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > maxBodyBytes) {
      throw new Error("request_too_large");
    }
    chunks.push(chunk);
  }

  const raw = Buffer.concat(chunks).toString("utf8");
  if (!raw) {
    return {};
  }
  const contentType = request.headers["content-type"] || "";
  if (contentType.includes("application/json")) {
    return JSON.parse(raw);
  }
  return { rawText: raw };
}

async function readQueueItems() {
  const files = await listFiles(paths.queue, [".json"]);
  const items = [];
  for (const filePath of files) {
    items.push(await readJson(filePath));
  }
  return items.sort((a, b) => String(b.updatedAt || "").localeCompare(String(a.updatedAt || "")));
}

async function runOperationalStep(config) {
  const matched = await matching.run(config);
  const podResults = await pod.run(config);
  const notified = await notify.run(config);
  return { matched: matched.length, pod: podResults.length, notified: notified.length };
}

async function appendApiMetrics(steps) {
  const items = await readQueueItems();
  const autoMatched = items.filter((item) => item.matching?.mode === "auto").length;
  const humanRequired = items.filter((item) => /humaine|humain/.test(item.statut || "")).length;
  const podAnomalies = items.reduce((sum, item) => sum + (item.pod?.anomalyCount || 0), 0);
  await appendJsonLine(paths.metrics, {
    at: new Date().toISOString(),
    source: "api_server",
    ingest_processed: steps.ingested || 0,
    matching_processed: steps.matched,
    pod_processed: steps.pod,
    notify_processed: steps.notified,
    processed_total: (steps.ingested || 0) + steps.matched + steps.pod + steps.notified,
    queue_size: items.length,
    auto_match_rate: items.length ? Number((autoMatched / items.length).toFixed(3)) : 0,
    human_review_rate: items.length ? Number((humanRequired / items.length).toFixed(3)) : 0,
    anomaly_rate: items.length ? Number((podAnomalies / items.length).toFixed(3)) : 0,
    pod_anomalies: podAnomalies,
    duration_ms: 0,
  });
}

async function handleSubmit(request, response, config) {
  const body = await readBody(request);
  const rawText = String(body.rawText || body.message || "").trim();
  if (!rawText) {
    sendJson(response, 400, { error: "rawText_required" });
    return;
  }

  const item = await ingest.processRawText(rawText, config, body.sourceFile || "api-request.txt");
  const steps = await runOperationalStep(config);
  steps.ingested = 1;
  await appendApiMetrics(steps);
  const refreshed = await readJson(path.join(paths.queue, `${item.id}.json`));
  sendJson(response, 201, { item: refreshed, automation: steps });
}

async function handlePod(request, response, config, id) {
  const body = await readBody(request);
  const rawText = String(body.rawText || body.podText || "").trim();
  if (!rawText) {
    sendJson(response, 400, { error: "rawText_required" });
    return;
  }

  await fs.writeFile(path.join(paths.podInbox, `${id}-pod.txt`), rawText, "utf8");
  const steps = await runOperationalStep(config);
  await appendApiMetrics(steps);
  const filePath = path.join(paths.queue, `${id}.json`);
  try {
    sendJson(response, 200, { item: await readJson(filePath), automation: steps });
  } catch {
    sendJson(response, 404, { error: "request_not_found", automation: steps });
  }
}

async function serveStatic(response, relativePath) {
  const safeRelative = relativePath.replace(/^\/+/, "") || "dashboard.html";
  const filePath = path.resolve(paths.root, safeRelative);
  if (!filePath.startsWith(paths.root)) {
    sendJson(response, 403, { error: "forbidden" });
    return;
  }

  try {
    const content = await fs.readFile(filePath);
    response.writeHead(200, {
      "Content-Type": mimeTypes[path.extname(filePath)] || "application/octet-stream",
      "Cache-Control": "no-store",
    });
    response.end(content);
  } catch {
    sendJson(response, 404, { error: "not_found" });
  }
}

async function handleRequest(request, response, config) {
  const url = new URL(request.url, `http://127.0.0.1:${PORT}`);

  try {
    if (request.method === "POST" && url.pathname === "/automation/intake") {
      await handleSubmit(request, response, config);
      return;
    }

    if (request.method === "GET" && url.pathname === "/automation/health") {
      sendJson(response, 200, {
        automation: "ok",
        poc: await checkPocLink(config),
        queueSize: (await readQueueItems()).length,
      });
      return;
    }

    if (request.method === "GET" && url.pathname === "/automation/queue") {
      sendJson(response, 200, { items: await readQueueItems() });
      return;
    }

    const queueMatch = url.pathname.match(/^\/automation\/queue\/([^/]+)$/);
    if (request.method === "GET" && queueMatch) {
      const filePath = path.join(paths.queue, `${queueMatch[1]}.json`);
      sendJson(response, 200, { item: await readJson(filePath) });
      return;
    }

    const podMatch = url.pathname.match(/^\/automation\/pod\/([^/]+)$/);
    if (request.method === "POST" && podMatch) {
      await handlePod(request, response, config, podMatch[1]);
      return;
    }

    if (request.method === "GET" && url.pathname === "/automation/metrics") {
      await serveStatic(response, "logs/metrics.jsonl");
      return;
    }

    if (request.method === "GET") {
      await serveStatic(response, url.pathname === "/" ? "dashboard.html" : url.pathname);
      return;
    }

    sendJson(response, 405, { error: "method_not_allowed" });
  } catch (error) {
    sendJson(response, 500, { error: error.message });
  }
}

async function main() {
  await ensureAutomationDirs();
  const config = await loadConfig();
  createServer((request, response) => {
    handleRequest(request, response, config);
  }).listen(PORT, () => {
    console.log(`[automation-api] listening on http://127.0.0.1:${PORT}/`);
    console.log(`[automation-api] dashboard ${pathToFileURL(path.join(paths.root, "dashboard.html")).href}`);
  });
}

main().catch((error) => {
  console.error(`[automation-api] startup failed: ${error.message}`);
  process.exitCode = 1;
});
