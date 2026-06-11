const fs = require("node:fs/promises");
const path = require("node:path");
const {
  appendJsonLine,
  listFiles,
  moveFileSafe,
  paths,
  readJson,
  withRetry,
  writeJsonAtomic,
} = require("../lib/common");

function detectPodAnomalies(podText, queueItems, preferredId = null) {
  const lower = podText.toLowerCase();
  const matchedItem =
    queueItems.find((item) => preferredId && item.id === preferredId) ||
    queueItems.find((item) => item.id && lower.includes(item.id.toLowerCase())) ||
    queueItems[0] ||
    null;
  const expectedDestination = matchedItem?.extraction?.destination;
  const anomalies = [];

  if (expectedDestination && !lower.includes(String(expectedDestination).toLowerCase())) {
    anomalies.push({
      severity: "high",
      message: `destination POD differente ou absente: ${expectedDestination}`,
    });
  }
  if (/manquant|avarie|retard|refus|endommag/i.test(podText)) {
    anomalies.push({
      severity: "high",
      message: "mot-cle litige detecte dans la preuve de livraison",
    });
  }
  if (!/livr|recu|signature|cachet/i.test(podText)) {
    anomalies.push({
      severity: "medium",
      message: "preuve de reception faible ou non explicite",
    });
  }

  return { matchedItem, anomalies };
}

async function processPodFile(filePath) {
  const podText = await fs.readFile(filePath, "utf8");
  const preferredId = path.basename(filePath).replace(/-pod\.txt$/i, "");
  const queueFiles = await listFiles(paths.queue, [".json"]);
  const queueItems = [];
  for (const queueFile of queueFiles) {
    queueItems.push(await readJson(queueFile));
  }

  return withRetry(`pod:${path.basename(filePath)}`, async () => {
    const { matchedItem, anomalies } = detectPodAnomalies(podText, queueItems, preferredId);
    if (matchedItem) {
      const queuePath = path.join(paths.queue, `${matchedItem.id}.json`);
      const status = anomalies.length ? "verification_humaine_requise" : "verification_complete";
      const updated = {
        ...matchedItem,
        updatedAt: new Date().toISOString(),
        statut: status,
        pod: {
          sourceFile: path.basename(filePath),
          checkedAt: new Date().toISOString(),
          anomalyCount: anomalies.length,
          anomalies,
        },
        history: [
          ...(matchedItem.history || []),
          { at: new Date().toISOString(), pipeline: "pod", status },
        ],
      };
      await writeJsonAtomic(queuePath, updated);
    }
    await moveFileSafe(filePath, paths.processed);
    return { matched: Boolean(matchedItem), anomalyCount: anomalies.length };
  }, async (error) => {
    await appendJsonLine(paths.events, {
      at: new Date().toISOString(),
      level: "error",
      label: "pod:permanent_failure",
      file: path.basename(filePath),
      message: error.message,
    });
  });
}

async function run() {
  const files = await listFiles(paths.podInbox, [".txt"]);
  const processed = [];
  for (const filePath of files) {
    try {
      processed.push(await processPodFile(filePath));
    } catch (error) {
      console.error(`[automation] POD failed permanently for ${path.basename(filePath)}: ${error.message}`);
    }
  }
  return processed;
}

module.exports = { run };
