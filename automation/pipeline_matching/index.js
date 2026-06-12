const path = require("node:path");
const { pathToFileURL } = require("node:url");
const {
  appendJsonLine,
  listFiles,
  paths,
  readJson,
  withRetry,
  writeJsonAtomic,
} = require("../lib/common");

async function loadPocMatchingEngine() {
  const modulePath = path.resolve(__dirname, "..", "..", "poc", "matching-engine.mjs");
  return import(pathToFileURL(modulePath).href);
}

function toAutomationMatch(match) {
  return {
    carrierId: match.carrierId,
    carrier: match.carrier.company,
    carrierDetails: match.carrier,
    score: Number((match.score / 100).toFixed(3)),
    score100: match.score,
    compatible: match.compatible,
    estimatedPriceMad: Math.round(match.estimatedPrice),
    estimatedCarbonSavingKg: Math.round(match.estimatedCarbonSaving),
    eta: match.eta,
    reasons: match.reasons,
    blockers: match.blockers,
  };
}

function buildRequest(extraction) {
  return {
    origin: extraction.origin,
    destination: extraction.destination,
    vehicleType: extraction.vehicleType,
    shipmentDate: extraction.shipmentDate,
    tonnage: Number(extraction.tonnage),
    urgency: extraction.urgency || "normal",
    cargoDescription: extraction.cargoDescription || "",
  };
}

async function processQueueFile(filePath, config) {
  const item = await readJson(filePath);
  if (item.statut !== "extraction_validee") {
    return null;
  }

  return withRetry(`matching:${item.id}`, async () => {
    const { analyzeShipmentRequest } = await loadPocMatchingEngine();
    const request = buildRequest(item.extraction || {});
    const analysis = analyzeShipmentRequest(request);
    const matches = analysis.compatibleMatches.map(toAutomationMatch);
    const excluded = analysis.excludedMatches.map(toAutomationMatch);
    const best = matches[0] || null;
    const auto = Boolean(best && best.score >= config.CONFIDENCE_THRESHOLD_AUTO);

    const updated = {
      ...item,
      updatedAt: new Date().toISOString(),
      statut: auto ? "matching_auto_valide" : "matching_humain_requis",
      matching: {
        mode: auto ? "auto" : "suggestion_humaine",
        selectedCarrier: best,
        candidates: matches,
        excluded,
        decisionLog: [
          ...analysis.decisionLog,
          "Matching calcule par le moteur POC pour eviter une derive entre automation et demo.",
        ],
      },
      history: [
        ...(item.history || []),
        { at: new Date().toISOString(), pipeline: "matching", status: auto ? "matching_auto_valide" : "matching_humain_requis" },
      ],
    };

    await writeJsonAtomic(filePath, updated);
    return updated;
  }, async (error) => {
    item.statut = "erreur_permanente";
    item.error = { pipeline: "matching", message: error.message, at: new Date().toISOString() };
    await writeJsonAtomic(filePath, item);
    await appendJsonLine(paths.events, {
      at: new Date().toISOString(),
      level: "error",
      label: "matching:permanent_failure",
      requestId: item.id,
      message: error.message,
    });
  });
}

async function run(config) {
  const files = await listFiles(paths.queue, [".json"]);
  const processed = [];
  for (const filePath of files) {
    const result = await processQueueFile(filePath, config);
    if (result) {
      processed.push(result);
    }
  }
  return processed;
}

module.exports = { run };
