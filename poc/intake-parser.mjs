import { cargoHints, cityLexicon, urgencyLexicon, vehicleLexicon } from "./lexicon.mjs";
import { addDays, normalizeKey, parseDecimal, uniqueValues } from "./utils.mjs";

export const REQUIRED_SHIPMENT_FIELDS = [
  "origin",
  "destination",
  "vehicleType",
  "shipmentDate",
  "tonnage",
];

function createAlert(field, message, severity = "medium") {
  return { field, message, severity };
}

function toConfidence(found, strong = false) {
  if (!found) {
    return 0;
  }

  return strong ? 0.92 : 0.68;
}

function buildCityGroup() {
  return cityLexicon.pattern;
}

function parseDateCandidates(rawText) {
  const normalized = normalizeKey(rawText);
  const candidates = [];
  const today = new Date().toISOString().slice(0, 10);

  const isoMatches = [...normalized.matchAll(/\b(20\d{2})-(\d{2})-(\d{2})\b/g)];
  isoMatches.forEach((match) => {
    candidates.push({ value: `${match[1]}-${match[2]}-${match[3]}`, confidence: 0.92, source: "explicit" });
  });

  const frMatches = [...normalized.matchAll(/\b(\d{1,2})[/-](\d{1,2})[/-](20\d{2})\b/g)];
  frMatches.forEach((match) => {
    const day = match[1].padStart(2, "0");
    const month = match[2].padStart(2, "0");
    candidates.push({ value: `${match[3]}-${month}-${day}`, confidence: 0.88, source: "explicit" });
  });

  if (candidates.some((candidate) => candidate.source === "explicit")) {
    return candidates.filter((candidate) => candidate.source === "explicit");
  }

  if (normalized.includes("demain")) {
    candidates.push({ value: addDays(today, 1), confidence: 0.65, source: "relative" });
  }

  if (normalized.includes("aujourd hui")) {
    candidates.push({ value: today, confidence: 0.65, source: "relative" });
  }

  return candidates;
}

function parseRoute(rawText) {
  const normalized = normalizeKey(rawText);
  const cityGroup = buildCityGroup();
  const alerts = [];

  const routePatterns = [
    {
      regex: new RegExp(
        `(?:de|depuis|origine|depart)\\s+(?<origin>${cityGroup})\\s+(?:vers|a|pour|destination)\\s+(?<destination>${cityGroup})`
      ),
      confidence: 0.93,
    },
    {
      regex: new RegExp(`(?<origin>${cityGroup})\\s*(?:->|vers)\\s*(?<destination>${cityGroup})`),
      confidence: 0.88,
    },
    {
      regex: new RegExp(
        `chargement\\s+(?<origin>${cityGroup}).*?(?:livraison|destination)\\s+(?<destination>${cityGroup})`
      ),
      confidence: 0.85,
    },
  ];

  let origin = null;
  let destination = null;
  let originConfidence = 0;
  let destinationConfidence = 0;

  routePatterns.some(({ regex, confidence }) => {
    const match = regex.exec(normalized);
    if (!match?.groups?.origin || !match?.groups?.destination) {
      return false;
    }

    origin = cityLexicon.canonicalize(match.groups.origin);
    destination = cityLexicon.canonicalize(match.groups.destination);
    originConfidence = confidence;
    destinationConfidence = confidence;
    return Boolean(origin && destination);
  });

  const explicitOrigin = normalized.match(
    new RegExp(
      `(?:origine|depart|chargement)\\s*[:\\-]?\\s*(?:de|depuis|a|au|du)?\\s*(?<origin>${cityGroup})`
    )
  );
  const explicitDestination = normalized.match(
    new RegExp(`(?:destination|livraison)\\s*[:\\-]?\\s*(?<destination>${cityGroup})`)
  );

  if (explicitOrigin?.groups?.origin) {
    const explicitValue = cityLexicon.canonicalize(explicitOrigin.groups.origin);
    if (origin && explicitValue && explicitValue !== origin) {
      alerts.push(createAlert("origin", "Plusieurs origines possibles detectees.", "high"));
      origin = null;
      originConfidence = 0;
    } else if (explicitValue) {
      origin = explicitValue;
      originConfidence = Math.max(originConfidence, 0.9);
    }
  }

  if (explicitDestination?.groups?.destination) {
    const explicitValue = cityLexicon.canonicalize(explicitDestination.groups.destination);
    if (destination && explicitValue && explicitValue !== destination) {
      alerts.push(createAlert("destination", "Plusieurs destinations possibles detectees.", "high"));
      destination = null;
      destinationConfidence = 0;
    } else if (explicitValue) {
      destination = explicitValue;
      destinationConfidence = Math.max(destinationConfidence, 0.9);
    }
  }

  if (!origin || !destination) {
    const mentioned = cityLexicon.uniqueCanonicals(normalized);
    if (mentioned.length === 2 && !origin && !destination) {
      [origin, destination] = mentioned;
      originConfidence = 0.55;
      destinationConfidence = 0.55;
    } else if (mentioned.length > 2 && (!origin || !destination)) {
      alerts.push(createAlert("route", "Plusieurs villes detectees sans route certaine.", "medium"));
    }
  }

  return {
    origin,
    destination,
    confidenceByField: {
      origin: originConfidence,
      destination: destinationConfidence,
    },
    alerts,
  };
}

function parseSingleValue(rawText, lexicon, field, highLabel) {
  const matches = lexicon.uniqueCanonicals(rawText);

  if (matches.length === 1) {
    return {
      value: matches[0],
      confidence: highLabel ? 0.9 : 0.72,
      alerts: [],
    };
  }

  if (matches.length > 1) {
    return {
      value: null,
      confidence: 0,
      alerts: [createAlert(field, `Valeur ${field} ambigue detectee.`, "high")],
    };
  }

  return {
    value: null,
    confidence: 0,
    alerts: [],
  };
}

function parseTonnage(rawText) {
  const normalized = normalizeKey(rawText);
  const values = [...normalized.matchAll(/\b(\d+(?:[.,]\d+)?)\s*(?:t|tonne|tonnes)\b/g)].map((match) =>
    parseDecimal(match[1])
  );
  const distinct = uniqueValues(values.filter(Boolean));

  if (distinct.length === 1) {
    return { tonnage: distinct[0], confidence: 0.9, alerts: [] };
  }

  if (distinct.length > 1) {
    return {
      tonnage: null,
      confidence: 0,
      alerts: [createAlert("tonnage", "Plusieurs tonnages differents ont ete detectes.", "high")],
    };
  }

  return { tonnage: null, confidence: 0, alerts: [] };
}

function parseShipmentDate(rawText) {
  const candidates = parseDateCandidates(rawText);
  const uniqueDates = uniqueValues(candidates.map((candidate) => candidate.value));

  if (uniqueDates.length === 1) {
    const best = candidates.sort((left, right) => right.confidence - left.confidence)[0];
    return { shipmentDate: best.value, confidence: best.confidence, alerts: [] };
  }

  if (uniqueDates.length > 1) {
    return {
      shipmentDate: null,
      confidence: 0,
      alerts: [createAlert("shipmentDate", "Plusieurs dates contradictoires detectees.", "high")],
    };
  }

  return { shipmentDate: null, confidence: 0, alerts: [] };
}

function parseCargoDescription(rawText) {
  const lines = rawText
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  for (const line of lines) {
    const normalized = normalizeKey(line);

    if (
      normalized.startsWith("marchandise") ||
      normalized.startsWith("produit") ||
      normalized.startsWith("chargement")
    ) {
      return {
        cargoDescription: line.split(":").slice(1).join(":").trim() || line,
        confidence: 0.88,
      };
    }

    if (cargoHints.some((hint) => normalized.includes(hint))) {
      return { cargoDescription: line, confidence: 0.65 };
    }
  }

  return { cargoDescription: "", confidence: 0 };
}

export function parseShipmentIntake(rawText) {
  const route = parseRoute(rawText);
  const vehicle = parseSingleValue(rawText, vehicleLexicon, "vehicleType", true);
  const urgency = parseSingleValue(rawText, urgencyLexicon, "urgency", false);
  const tonnage = parseTonnage(rawText);
  const shipmentDate = parseShipmentDate(rawText);
  const cargo = parseCargoDescription(rawText);

  const alerts = [
    ...route.alerts,
    ...vehicle.alerts,
    ...urgency.alerts,
    ...tonnage.alerts,
    ...shipmentDate.alerts,
  ];

  const draft = {
    rawText,
    origin: route.origin,
    destination: route.destination,
    shipmentDate: shipmentDate.shipmentDate,
    vehicleType: vehicle.value,
    tonnage: tonnage.tonnage,
    cargoDescription: cargo.cargoDescription,
    urgency: urgency.value,
    confidenceByField: {
      origin: route.confidenceByField.origin,
      destination: route.confidenceByField.destination,
      shipmentDate: shipmentDate.confidence,
      vehicleType: vehicle.confidence,
      tonnage: tonnage.confidence,
      cargoDescription: cargo.confidence,
      urgency: urgency.confidence,
    },
    missingFields: [],
    alerts,
  };

  draft.missingFields = REQUIRED_SHIPMENT_FIELDS.filter((field) => {
    const value = draft[field];
    return value === null || value === undefined || value === "";
  });

  return draft;
}

export function buildShipmentRequest(values) {
  const request = {
    rawText: values.rawText ?? "",
    origin: values.origin || "",
    destination: values.destination || "",
    shipmentDate: values.shipmentDate || "",
    vehicleType: values.vehicleType || "",
    tonnage: parseDecimal(values.tonnage) ?? 0,
    cargoDescription: values.cargoDescription?.trim() ?? "",
    urgency: values.urgency || "normal",
  };

  const missingFields = REQUIRED_SHIPMENT_FIELDS.filter((field) => {
    if (field === "tonnage") {
      return !(request.tonnage > 0);
    }

    return !request[field];
  });

  return {
    ...request,
    missingFields,
    isValid: missingFields.length === 0,
  };
}
