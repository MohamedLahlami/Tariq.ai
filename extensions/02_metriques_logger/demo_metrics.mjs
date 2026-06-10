import { parseShipmentIntake } from "../../poc/intake-parser.mjs";
import { analyzeShipmentRequest } from "../../poc/matching-engine.mjs";
import {
  appendMetric,
  averageMatchScore,
  buildMetric,
  createTimer,
  extractionCompleteness,
  ambiguityDetected
} from "./metrics_logger.mjs";

const outputPath = new URL("./metrics.demo.jsonl", import.meta.url);
const rawText =
  "Bonjour, besoin demain d'un camion frigorifique pour 14 tonnes. Depart Agadir vers Casablanca urgent.";

const timer = createTimer();
const parsed = parseShipmentIntake(rawText);
const extractionDuration = timer.stop();

appendMetric(
  buildMetric("extraction_completeness_rate", extractionCompleteness(parsed), {
    missingFields: parsed.missingFields
  }),
  outputPath
);

appendMetric(
  buildMetric("ambiguity_detected_rate", ambiguityDetected(parsed), {
    alertsCount: parsed.alerts.length
  }),
  outputPath
);

appendMetric(buildMetric("llm_call_duration_ms", extractionDuration, { mode: "local_parser_demo" }), outputPath);

const request = {
  origin: "Agadir",
  destination: "Casablanca",
  shipmentDate: "2026-04-13",
  vehicleType: "frigorifique",
  tonnage: 14,
  cargoDescription: "produits agroalimentaires",
  urgency: "urgent"
};

const matching = analyzeShipmentRequest(request);

appendMetric(
  buildMetric("avg_match_score", averageMatchScore(matching.compatibleMatches), {
    compatibleMatches: matching.compatibleMatches.length
  }),
  outputPath
);

console.log(`Metriques demo ecrites dans ${outputPath.pathname}`);

