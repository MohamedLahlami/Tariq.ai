const path = require("node:path");
const {
  appendJsonLine,
  listFiles,
  paths,
  readJson,
  withRetry,
  writeJsonAtomic,
} = require("../lib/common");

const carriers = [
  {
    id: "TRK-001",
    company: "Atlas Retour",
    currentCity: "Agadir",
    vehicleType: "frigorifique",
    capacity: 18,
    reliability: 96,
    zones: ["Agadir", "Casablanca", "Marrakech"],
    preferredCorridors: ["Agadir|Casablanca", "Casablanca|Agadir"],
    returnAdvantage: true,
    availability: "12/04 18:00",
    availabilityRank: 9,
  },
  {
    id: "TRK-002",
    company: "Souss Express",
    currentCity: "Casablanca",
    vehicleType: "bache",
    capacity: 22,
    reliability: 91,
    zones: ["Casablanca", "Agadir", "Kenitra"],
    preferredCorridors: ["Casablanca|Agadir", "Kenitra|Casablanca"],
    returnAdvantage: false,
    availability: "13/04 07:30",
    availabilityRank: 7,
  },
  {
    id: "TRK-003",
    company: "Maghreb Plateau",
    currentCity: "Marrakech",
    vehicleType: "plateau",
    capacity: 20,
    reliability: 88,
    zones: ["Marrakech", "Agadir", "Casablanca", "Fes"],
    preferredCorridors: ["Marrakech|Casablanca", "Agadir|Marrakech"],
    returnAdvantage: true,
    availability: "13/04 05:00",
    availabilityRank: 6,
  },
  {
    id: "TRK-004",
    company: "Casa Fourgon Service",
    currentCity: "Casablanca",
    vehicleType: "fourgon",
    capacity: 8,
    reliability: 93,
    zones: ["Casablanca", "Rabat", "Kenitra", "Tanger"],
    preferredCorridors: ["Casablanca|Kenitra", "Casablanca|Tanger"],
    returnAdvantage: false,
    availability: "12/04 14:00",
    availabilityRank: 8,
  },
  {
    id: "TRK-005",
    company: "Nord Sud Logistics",
    currentCity: "Kenitra",
    vehicleType: "bache",
    capacity: 15,
    reliability: 89,
    zones: ["Kenitra", "Casablanca", "Agadir", "Tanger"],
    preferredCorridors: ["Kenitra|Casablanca", "Casablanca|Agadir"],
    returnAdvantage: true,
    availability: "13/04 10:00",
    availabilityRank: 5,
  },
  {
    id: "TRK-006",
    company: "Froid Atlas",
    currentCity: "Marrakech",
    vehicleType: "frigorifique",
    capacity: 14,
    reliability: 94,
    zones: ["Marrakech", "Agadir", "Casablanca"],
    preferredCorridors: ["Agadir|Casablanca", "Marrakech|Agadir"],
    returnAdvantage: false,
    availability: "12/04 21:00",
    availabilityRank: 7,
  },
];

const distanceMatrix = {
  "Casablanca|Agadir": 460,
  "Agadir|Casablanca": 460,
  "Casablanca|Marrakech": 240,
  "Marrakech|Casablanca": 240,
  "Casablanca|Kenitra": 140,
  "Kenitra|Casablanca": 140,
  "Casablanca|Tanger": 340,
  "Tanger|Casablanca": 340,
  "Casablanca|Rabat": 90,
  "Rabat|Casablanca": 90,
  "Agadir|Marrakech": 250,
  "Marrakech|Agadir": 250,
  "Kenitra|Agadir": 510,
  "Agadir|Kenitra": 510,
  "Fes|Casablanca": 290,
  "Casablanca|Fes": 290,
};

const pricePerKm = {
  bache: 9.8,
  frigorifique: 12.3,
  plateau: 10.6,
  fourgon: 7.4,
};

const urgencyFactor = {
  normal: 1,
  urgent: 1.1,
  critique: 1.18,
};

function distanceFor(origin, destination) {
  return distanceMatrix[`${origin}|${destination}`] || 320;
}

function estimatePrice(request, carrier) {
  const distance = distanceFor(request.origin, request.destination);
  const baseRate = pricePerKm[request.vehicleType] || 9;
  const urgencyMultiplier = urgencyFactor[request.urgency] || 1;
  const tonnageMultiplier = request.tonnage > 15 ? 1.1 : request.tonnage > 10 ? 1.05 : 1;
  const returnMultiplier = carrier.returnAdvantage ? 0.95 : 1.03;
  return distance * baseRate * urgencyMultiplier * tonnageMultiplier * returnMultiplier;
}

function analyzeCarrier(request, carrier) {
  const blockers = [];
  const breakdown = [];

  if (carrier.vehicleType !== request.vehicleType) {
    blockers.push(`vehicule incompatible: ${carrier.vehicleType}`);
  } else {
    breakdown.push({ label: "compatibilite vehicule", value: 32 });
  }

  if (Number(carrier.capacity) < Number(request.tonnage || 0)) {
    blockers.push(`capacite insuffisante: ${carrier.capacity} t`);
  } else {
    breakdown.push({ label: "capacite disponible", value: 16 });
  }

  if (!carrier.zones.includes(request.destination)) {
    blockers.push("destination hors couverture");
  } else {
    breakdown.push({ label: "destination couverte", value: 12 });
  }

  if (carrier.currentCity === request.origin) {
    breakdown.push({ label: "camion deja a l'origine", value: 14 });
  } else if (carrier.zones.includes(request.origin)) {
    breakdown.push({ label: "origine couverte", value: 8 });
  } else {
    blockers.push("origine hors zone");
  }

  if (carrier.preferredCorridors.includes(`${request.origin}|${request.destination}`)) {
    breakdown.push({ label: "corridor prefere", value: 8 });
  }

  if (carrier.returnAdvantage) {
    breakdown.push({ label: "retour compatible", value: 10 });
  }

  breakdown.push({ label: "fiabilite interne", value: Math.max(0, Math.round((carrier.reliability - 80) * 0.45)) });
  breakdown.push({ label: "disponibilite", value: Math.max(2, Math.round(carrier.availabilityRank * 0.8)) });

  const rawScore = breakdown.reduce((sum, item) => sum + item.value, 0);
  const compatible = blockers.length === 0;
  return {
    carrierId: carrier.id,
    carrier: carrier.company,
    score: compatible ? Number((rawScore / 100).toFixed(3)) : 0,
    score100: compatible ? rawScore : 0,
    compatible,
    estimatedPriceMad: Math.round(estimatePrice(request, carrier)),
    eta: carrier.availability,
    reasons: breakdown.map((item) => `${item.label} +${item.value}`),
    blockers,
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
    const request = buildRequest(item.extraction || {});
    const analyzed = carriers.map((carrier) => analyzeCarrier(request, carrier));
    const matches = analyzed.filter((match) => match.compatible).sort((a, b) => b.score - a.score);
    const excluded = analyzed.filter((match) => !match.compatible);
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
          `Distance retenue: ${distanceFor(request.origin, request.destination)} km.`,
          "Filtres durs: vehicule, capacite, couverture origine/destination.",
          best ? `Meilleure option: ${best.carrier} avec ${best.score100}/100.` : "Aucun transporteur compatible: escalade humaine.",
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
