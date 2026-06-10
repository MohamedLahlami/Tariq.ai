import { analyzeWithPilotCorridor } from "./corridor_filter.mjs";
import { parseDarijaFallback } from "./darija_fallback.mjs";
import { parseWithNlpCache } from "./nlp_cache.mjs";
import { enrichMatchesWithReliability } from "./reliability_scorer.mjs";

const rawText = "Salam, besoin ghdda camion frigo 14 tonnes men agadir l casa urgent";

const darijaDraft = parseDarijaFallback(rawText);
console.log("Fallback Darija:");
console.log(JSON.stringify(darijaDraft, null, 2));

const cachedParse = parseWithNlpCache(
  "Bonjour, besoin demain d'un camion frigorifique pour 14 tonnes. Depart Agadir vers Casablanca urgent."
);
console.log("\nCache NLP:");
console.log(JSON.stringify(cachedParse.cache, null, 2));

const request = {
  origin: "Agadir",
  destination: "Casablanca",
  shipmentDate: "2026-04-13",
  vehicleType: "frigorifique",
  tonnage: 14,
  cargoDescription: "produits agroalimentaires",
  urgency: "urgent"
};

const corridorResult = analyzeWithPilotCorridor(request);
const enrichedMatches = enrichMatchesWithReliability(corridorResult.compatibleMatches);

console.log("\nTop matches enrichis:");
console.log(
  JSON.stringify(
    enrichedMatches.slice(0, 3).map((match) => ({
      carrierId: match.carrierId,
      company: match.carrier.company,
      score: match.score,
      externalReliability: match.externalReliability
    })),
    null,
    2
  )
);

