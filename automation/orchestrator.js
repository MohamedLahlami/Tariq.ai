const { appendJsonLine, ensureAutomationDirs, listFiles, loadConfig, paths, readJson } = require("./lib/common");
const ingest = require("./pipeline_ingest");
const matching = require("./pipeline_matching");
const pod = require("./pipeline_pod");
const notify = require("./pipeline_notify");

let stopping = false;

process.on("SIGINT", () => {
  stopping = true;
  console.log("\n[automation] stopping after current cycle...");
});

process.on("SIGTERM", () => {
  stopping = true;
});

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function summarizeQueue() {
  const files = await listFiles(paths.queue, [".json"]);
  const items = [];
  for (const filePath of files) {
    try {
      items.push(await readJson(filePath));
    } catch {
      // Ignore a file being atomically replaced during the scan.
    }
  }

  const autoMatched = items.filter((item) => item.matching?.mode === "auto").length;
  const humanRequired = items.filter((item) => /humaine|humain/.test(item.statut || "")).length;
  const podAnomalies = items.reduce((sum, item) => sum + (item.pod?.anomalyCount || 0), 0);

  return {
    queue_size: items.length,
    auto_match_rate: items.length ? Number((autoMatched / items.length).toFixed(3)) : 0,
    human_review_rate: items.length ? Number((humanRequired / items.length).toFixed(3)) : 0,
    anomaly_rate: items.length ? Number((podAnomalies / items.length).toFixed(3)) : 0,
    pod_anomalies: podAnomalies,
  };
}

async function runCycle(config) {
  const startedAt = Date.now();
  const cycle = {
    at: new Date().toISOString(),
    ingest_processed: 0,
    matching_processed: 0,
    pod_processed: 0,
    notify_processed: 0,
    errors: 0,
  };

  try {
    cycle.ingest_processed = (await ingest.run(config)).length;
  } catch (error) {
    cycle.errors += 1;
    console.error(`[automation] cycle ingest error: ${error.message}`);
  }

  try {
    cycle.matching_processed = (await matching.run(config)).length;
  } catch (error) {
    cycle.errors += 1;
    console.error(`[automation] cycle matching error: ${error.message}`);
  }

  try {
    cycle.pod_processed = (await pod.run(config)).length;
  } catch (error) {
    cycle.errors += 1;
    console.error(`[automation] cycle pod error: ${error.message}`);
  }

  try {
    cycle.notify_processed = (await notify.run(config)).length;
  } catch (error) {
    cycle.errors += 1;
    console.error(`[automation] cycle notify error: ${error.message}`);
  }

  const queueSummary = await summarizeQueue();
  const metrics = {
    ...cycle,
    ...queueSummary,
    processed_total:
      cycle.ingest_processed + cycle.matching_processed + cycle.pod_processed + cycle.notify_processed,
    duration_ms: Date.now() - startedAt,
  };

  await appendJsonLine(paths.metrics, metrics);
  console.log(
    `[automation] cycle ${metrics.at} processed=${metrics.processed_total} auto_match_rate=${metrics.auto_match_rate} anomalies=${metrics.pod_anomalies}`
  );
}

async function main() {
  await ensureAutomationDirs();
  const config = await loadConfig();
  const once = process.argv.includes("--once");

  console.log("[automation] wrapper externe demarre. Extraction via API POC si disponible; matching partage le moteur POC.");
  do {
    await runCycle(config);
    if (once || stopping) {
      break;
    }
    await sleep(Math.max(1, Number(config.POLL_INTERVAL_SEC) || 30) * 1000);
  } while (!stopping);
}

main().catch((error) => {
  console.error(`[automation] fatal startup error: ${error.message}`);
  process.exitCode = 1;
});
