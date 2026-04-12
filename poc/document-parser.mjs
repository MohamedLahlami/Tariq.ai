import { cityLexicon } from "./lexicon.mjs";
import { dateDiffInDays, normalizeKey, parseDecimal } from "./utils.mjs";

function findLabeledValue(lines, label) {
  const entry = lines.find((line) => normalizeKey(line).startsWith(label));
  if (!entry) {
    return null;
  }

  return entry.split(":").slice(1).join(":").trim() || null;
}

function parseDate(rawText) {
  const normalized = normalizeKey(rawText);
  const iso = normalized.match(/\b(20\d{2})-(\d{2})-(\d{2})\b/);
  if (iso) {
    return { value: `${iso[1]}-${iso[2]}-${iso[3]}`, confidence: 0.92 };
  }

  const french = normalized.match(/\b(\d{1,2})[/-](\d{1,2})[/-](20\d{2})\b/);
  if (french) {
    const day = french[1].padStart(2, "0");
    const month = french[2].padStart(2, "0");
    return { value: `${french[3]}-${month}-${day}`, confidence: 0.88 };
  }

  return { value: "", confidence: 0 };
}

function parseQuantity(rawText) {
  const match = normalizeKey(rawText).match(/\b(\d+(?:[.,]\d+)?)\s*(?:t|tonne|tonnes)\b/);
  if (!match) {
    return { value: null, confidence: 0 };
  }

  return { value: parseDecimal(match[1]), confidence: 0.88 };
}

function parseStatus(rawText) {
  const normalized = normalizeKey(rawText);
  if (normalized.includes("livre conforme")) {
    return { value: "livre conforme", confidence: 0.9 };
  }

  if (normalized.includes("partielle") || normalized.includes("partiel")) {
    return { value: "livraison partielle", confidence: 0.82 };
  }

  if (normalized.includes("litige") || normalized.includes("refuse")) {
    return { value: "litige", confidence: 0.82 };
  }

  return { value: "", confidence: 0 };
}

export function parseProofOfDelivery(rawText) {
  const lines = rawText
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  const documentNumberMatch = rawText.match(/\bBL[-\s]?[A-Z0-9-]+\b/i);
  const originRaw = findLabeledValue(lines, "origine");
  const destinationRaw = findLabeledValue(lines, "destination");
  const carrierRaw = findLabeledValue(lines, "transporteur");
  const shipperRaw = findLabeledValue(lines, "expediteur");
  const observationsRaw = findLabeledValue(lines, "observations");

  const deliveryDate = parseDate(findLabeledValue(lines, "date de livraison") || rawText);
  const quantity = parseQuantity(findLabeledValue(lines, "quantite") || rawText);
  const status = parseStatus(findLabeledValue(lines, "statut") || rawText);

  return {
    rawText,
    documentNumber: documentNumberMatch?.[0] ?? "",
    shipper: shipperRaw ?? "",
    carrier: carrierRaw ?? "",
    origin: cityLexicon.canonicalize(originRaw || "") ?? "",
    destination: cityLexicon.canonicalize(destinationRaw || "") ?? "",
    deliveryDate: deliveryDate.value,
    quantity: quantity.value,
    status: status.value,
    observations: observationsRaw ?? "",
    confidenceByField: {
      documentNumber: documentNumberMatch ? 0.88 : 0,
      shipper: shipperRaw ? 0.85 : 0,
      carrier: carrierRaw ? 0.85 : 0,
      origin: originRaw ? 0.85 : 0,
      destination: destinationRaw ? 0.85 : 0,
      deliveryDate: deliveryDate.confidence,
      quantity: quantity.confidence,
      status: status.confidence,
      observations: observationsRaw ? 0.75 : 0,
    },
  };
}

function carrierMatches(selectedCarrier, proofCarrier) {
  if (!selectedCarrier || !proofCarrier) {
    return true;
  }

  const left = normalizeKey(selectedCarrier.company);
  const right = normalizeKey(proofCarrier);
  return left === right;
}

export function reconcileProofWithRequest(proofDraft, shipmentRequest, selectedCarrier) {
  const alerts = [];

  if (!shipmentRequest?.isValid) {
    return {
      status: "a_verifier",
      alerts: [
        {
          severity: "medium",
          field: "request",
          message: "Validez d'abord une demande structuree avant la reconciliation.",
          expected: "demande validee",
          actual: "aucune demande validee",
        },
      ],
    };
  }

  if (proofDraft.origin && proofDraft.origin !== shipmentRequest.origin) {
    alerts.push({
      severity: "high",
      field: "origin",
      message: "Origine differente entre la demande et la preuve.",
      expected: shipmentRequest.origin,
      actual: proofDraft.origin,
    });
  }

  if (proofDraft.destination && proofDraft.destination !== shipmentRequest.destination) {
    alerts.push({
      severity: "high",
      field: "destination",
      message: "Destination differente entre la demande et la preuve.",
      expected: shipmentRequest.destination,
      actual: proofDraft.destination,
    });
  }

  if (
    Number.isFinite(proofDraft.quantity) &&
    Number.isFinite(shipmentRequest.tonnage) &&
    Math.abs(proofDraft.quantity - shipmentRequest.tonnage) > 0.5
  ) {
    alerts.push({
      severity: Math.abs(proofDraft.quantity - shipmentRequest.tonnage) > 2 ? "high" : "medium",
      field: "tonnage",
      message: "Le tonnage livre ne correspond pas au tonnage demande.",
      expected: `${shipmentRequest.tonnage} t`,
      actual: `${proofDraft.quantity} t`,
    });
  }

  if (proofDraft.deliveryDate && shipmentRequest.shipmentDate) {
    const delta = dateDiffInDays(proofDraft.deliveryDate, shipmentRequest.shipmentDate);
    if (delta !== null && delta !== 0) {
      alerts.push({
        severity: Math.abs(delta) > 2 ? "high" : "medium",
        field: "shipmentDate",
        message: "La date de livraison differe de la date souhaitee.",
        expected: shipmentRequest.shipmentDate,
        actual: proofDraft.deliveryDate,
      });
    }
  }

  if (!carrierMatches(selectedCarrier, proofDraft.carrier)) {
    alerts.push({
      severity: "high",
      field: "carrier",
      message: "Le transporteur detecte sur la preuve ne correspond pas a l'option retenue.",
      expected: selectedCarrier.company,
      actual: proofDraft.carrier,
    });
  }

  const status = alerts.some((alert) => alert.severity === "high")
    ? "incoherent"
    : alerts.length
      ? "a_verifier"
      : "conforme";

  return { status, alerts };
}
