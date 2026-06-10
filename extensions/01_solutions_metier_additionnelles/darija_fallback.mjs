import fs from "node:fs";

const dictionaryPath = new URL("./darija_keywords.json", import.meta.url);

function normalize(text) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function loadDictionary() {
  return JSON.parse(fs.readFileSync(dictionaryPath, "utf8"));
}

function findCity(normalizedText, cityMap, afterWords) {
  for (const word of afterWords) {
    const pattern = new RegExp(`\\b${word}\\s+([a-z]+)\\b`);
    const match = normalizedText.match(pattern);

    if (match && cityMap[match[1]]) {
      return cityMap[match[1]];
    }
  }

  return null;
}

export function parseDarijaFallback(rawText) {
  const dictionary = loadDictionary();
  const normalized = normalize(rawText);
  const cityMap = dictionary.villes;
  const vehicleMap = dictionary.vehicules;

  const routeArrow = normalized.match(/\b([a-z]+)\s*(?:->|vers|l|a)\s*([a-z]+)\b/);
  const origin = routeArrow && cityMap[routeArrow[1]]
    ? cityMap[routeArrow[1]]
    : findCity(normalized, cityMap, ["men", "mn", "de", "depart"]);
  const destination = routeArrow && cityMap[routeArrow[2]]
    ? cityMap[routeArrow[2]]
    : findCity(normalized, cityMap, ["l", "vers", "destination", "livraison"]);

  const tonnageMatch = normalized.match(/\b(\d+(?:[.,]\d+)?)\s*(?:t|tonne|tonnes)\b/);
  const date = normalized.includes("ghdda") || normalized.includes("demain")
    ? "demain"
    : normalized.includes("lyoum") || normalized.includes("aujourd")
      ? "aujourd'hui"
      : null;

  const vehicleKey = Object.keys(vehicleMap).find((key) => normalized.includes(key));
  const urgent = Object.keys(dictionary.urgence).some((key) => normalized.includes(key));

  const draft = {
    rawText,
    origin,
    destination,
    shipmentDate: date,
    vehicleType: vehicleKey ? vehicleMap[vehicleKey] : null,
    tonnage: tonnageMatch ? Number(tonnageMatch[1].replace(",", ".")) : null,
    urgency: urgent ? "urgent" : "normal"
  };

  const missingFields = ["origin", "destination", "shipmentDate", "vehicleType", "tonnage"].filter(
    (field) => draft[field] === null || draft[field] === undefined || draft[field] === ""
  );

  return {
    ...draft,
    missingFields,
    source: "darija_fallback_local"
  };
}

