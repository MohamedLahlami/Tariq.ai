const fs = require("node:fs/promises");
const path = require("node:path");
const {
  appendJsonLine,
  averageConfidence,
  listFiles,
  makeRequestId,
  moveFileSafe,
  paths,
  withRetry,
  writeJsonAtomic,
} = require("../lib/common");
const { extractIntake } = require("../lib/poc_client");

function fallbackExtract(rawText) {
  const cityPattern = /(Casablanca|Agadir|Marrakech|Rabat|Tanger|Fes|Kenitra|Oujda|Safi|El Jadida)/gi;
  const cities = [...rawText.matchAll(cityPattern)].map((match) => match[1]);
  const tonnage = rawText.match(/(\d+(?:[.,]\d+)?)\s*(?:t|tonnes?|tonnage)/i);
  const date = rawText.match(/\b(20\d{2}-\d{2}-\d{2}|\d{1,2}[/-]\d{1,2}[/-]20\d{2})\b/);
  const vehicle = rawText.match(/\b(frigo|frigorifique|fourgon|plateau|bache|bachee|tautliner|camion|semi-remorque)\b/i);
  const vehicleMap = {
    frigo: "frigorifique",
    frigorifique: "frigorifique",
    fourgon: "fourgon",
    plateau: "plateau",
    bache: "bache",
    bachee: "bache",
    tautliner: "bache",
    camion: "bache",
    "semi-remorque": "bache",
  };

  const origin = cities[0] || null;
  const destination = cities.find((city) => city.toLowerCase() !== String(origin).toLowerCase()) || null;
  const confidenceByField = {
    origin: origin ? 0.85 : 0.2,
    destination: destination ? 0.85 : 0.2,
    shipmentDate: date ? 0.75 : 0.25,
    vehicleType: vehicle ? 0.7 : 0.25,
    tonnage: tonnage ? 0.75 : 0.25,
    cargoDescription: rawText.length > 20 ? 0.65 : 0.3,
  };

  return {
    rawText,
    origin,
    destination,
    shipmentDate: date ? date[1] : null,
    vehicleType: vehicle ? vehicleMap[vehicle[1].toLowerCase()] || vehicle[1].toLowerCase() : null,
    tonnage: tonnage ? Number.parseFloat(tonnage[1].replace(",", ".")) : null,
    cargoDescription: rawText.slice(0, 160),
    confidenceByField,
    missingFields: Object.entries(confidenceByField)
      .filter(([, confidence]) => confidence < 0.5)
      .map(([field]) => field),
    aiProvider: "automation:fallback-rules",
  };
}

function normalizeDraft(rawText, result) {
  const draft = result?.draft || result?.result || result?.intake || result;
  return draft && typeof draft === "object" ? { rawText, ...draft } : fallbackExtract(rawText);
}

async function processRawText(rawText, config, sourceFile = "api-request.txt") {
  const requestId = makeRequestId(sourceFile);
  let pocRuntime = null;
  const extracted = await withRetry(`ingest:${path.basename(sourceFile)}`, async () => {
    try {
      const pocResult = await extractIntake(config, rawText);
      pocRuntime = pocResult.runtime;
      return normalizeDraft(rawText, pocResult);
    } catch (error) {
      pocRuntime = {
        source: "automation_fallback",
        provider: "automation:fallback-rules",
        fallback: true,
        reason: error.message,
      };
      await appendJsonLine(paths.events, {
        at: new Date().toISOString(),
        level: "warn",
        label: "ingest:poc_fallback",
        file: path.basename(sourceFile),
        message: error.message,
      });
      return fallbackExtract(rawText);
    }
  });

  const confidence = averageConfidence(extracted.confidenceByField);
  const status =
    confidence >= config.CONFIDENCE_THRESHOLD_SUGGEST && !extracted.missingFields?.length
      ? "extraction_validee"
      : "validation_humaine_requise";

  const queueItem = {
    id: requestId,
    sourceFile: path.basename(sourceFile),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    statut: status,
    confidence,
    pocRuntime,
    extraction: extracted,
    history: [{ at: new Date().toISOString(), pipeline: "ingest", status }],
  };

  await writeJsonAtomic(path.join(paths.queue, `${requestId}.json`), queueItem);
  return queueItem;
}

async function processInboxFile(filePath, config) {
  const rawText = await fs.readFile(filePath, "utf8");
  const queueItem = await processRawText(rawText, config, path.basename(filePath));
  await moveFileSafe(filePath, paths.processed);
  return queueItem;
}

async function run(config) {
  const files = await listFiles(paths.inbox, [".txt", ".json"]);
  const processed = [];
  for (const filePath of files) {
    try {
      processed.push(await processInboxFile(filePath, config));
    } catch (error) {
      await appendJsonLine(paths.events, {
        at: new Date().toISOString(),
        level: "error",
        label: "ingest:permanent_failure",
        file: path.basename(filePath),
        message: error.message,
      });
      console.error(`[automation] ingest failed permanently for ${path.basename(filePath)}: ${error.message}`);
    }
  }
  return processed;
}

module.exports = { processRawText, run };
