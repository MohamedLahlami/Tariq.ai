import { carriers, distanceMatrix, pricePerKm, urgencyFactor, vehicleLabels } from "./data.mjs";

export function getDistance(origin, destination) {
  return distanceMatrix[`${origin}|${destination}`] ?? 320;
}

export function estimatePrice(request) {
  const distance = getDistance(request.origin, request.destination);
  const baseRate = pricePerKm[request.vehicleType] ?? 9;
  const urgencyMultiplier = urgencyFactor[request.urgency] ?? 1;
  const tonnageMultiplier = request.tonnage > 15 ? 1.1 : request.tonnage > 10 ? 1.05 : 1;
  const base = distance * baseRate * urgencyMultiplier * tonnageMultiplier;

  return {
    distance,
    base,
    minimum: base * 0.94,
    maximum: base * 1.08,
    summary: `${distance} km x ${baseRate.toFixed(1)} MAD/km`,
  };
}

export function estimateCarbon(distance, hasReturnAdvantage) {
  const baselineEmissionKg = distance * 0.92;
  const savingsRatio = hasReturnAdvantage ? 0.42 : 0.18;
  const savedKg = baselineEmissionKg * savingsRatio;

  return {
    baselineEmissionKg,
    savedKg,
  };
}

function analyzeCarrier(request, carrier) {
  const blockers = [];
  const breakdown = [];

  if (carrier.vehicleType !== request.vehicleType) {
    blockers.push(`vehicule incompatible (${vehicleLabels[carrier.vehicleType]})`);
  } else {
    breakdown.push({ label: "Compatibilite vehicule", value: 32 });
  }

  if (carrier.capacity < request.tonnage) {
    blockers.push(`capacite insuffisante (${carrier.capacity} t)`);
  } else {
    breakdown.push({ label: "Capacite disponible", value: 16 });
  }

  if (!carrier.zones.includes(request.destination)) {
    blockers.push("destination hors couverture declaree");
  } else {
    breakdown.push({ label: "Couverture destination", value: 12 });
  }

  if (carrier.currentCity === request.origin) {
    breakdown.push({ label: "Camion deja a l'origine", value: 14 });
  } else if (carrier.zones.includes(request.origin)) {
    breakdown.push({ label: "Zone d'origine couverte", value: 8 });
  } else {
    blockers.push("origine hors zone de travail");
  }

  if (carrier.preferredCorridors.includes(`${request.origin}|${request.destination}`)) {
    breakdown.push({ label: "Corridor prefere", value: 8 });
  }

  if (carrier.returnAdvantage) {
    breakdown.push({ label: "Retour compatible", value: 10 });
  }

  const reliabilityScore = Math.round((carrier.reliability - 80) * 0.45);
  breakdown.push({ label: "Fiabilite interne", value: reliabilityScore });

  const availabilityScore = Math.max(2, Math.round(carrier.availabilityRank * 0.8));
  breakdown.push({ label: "Disponibilite relative", value: availabilityScore });

  const rawScore = breakdown.reduce((sum, item) => sum + item.value, 0);
  const score = Math.min(100, rawScore);
  const price = estimatePrice(request);
  const priceMultiplier = carrier.returnAdvantage ? 0.95 : 1.03;
  const estimatedPrice = price.base * priceMultiplier;
  const estimatedCarbonSaving = estimateCarbon(price.distance, carrier.returnAdvantage).savedKg;

  return {
    carrierId: carrier.id,
    carrier,
    score,
    rawScore,
    scoreBreakdown: breakdown,
    reasons: breakdown.map((item) => `${item.label} +${item.value}`),
    blockers,
    estimatedPrice,
    estimatedCarbonSaving,
    eta: carrier.availability,
    compatible: blockers.length === 0,
  };
}

export function analyzeShipmentRequest(request) {
  const analyzed = carriers.map((carrier) => analyzeCarrier(request, carrier));
  const compatibleMatches = analyzed
    .filter((match) => match.compatible)
    .sort((left, right) => right.rawScore - left.rawScore);
  const excludedMatches = analyzed.filter((match) => !match.compatible);
  const price = estimatePrice(request);

  const decisionLog = [
    `Distance de reference retenue: ${price.distance} km.`,
    "Le moteur applique d'abord des filtres durs sur vehicule, capacite et couverture.",
    "Les bonus de score viennent du corridor prefere, du retour compatible, de la fiabilite et de la disponibilite.",
    compatibleMatches.length
      ? `La meilleure option actuelle est ${compatibleMatches[0].carrier.company} avec ${compatibleMatches[0].score}/100.`
      : "Aucun transporteur ne passe les filtres de base sur cette demande.",
  ];

  return {
    compatibleMatches,
    excludedMatches,
    price,
    bestMatchId: compatibleMatches[0]?.carrierId ?? null,
    decisionLog,
  };
}
