import { urgencyLabels, vehicleLabels } from "./data.mjs";
import { formatDate, formatMoney } from "./utils.mjs";

const FIELD_LABELS = {
  origin: "origine",
  destination: "destination",
  vehicleType: "type de vehicule",
  shipmentDate: "date souhaitee",
  tonnage: "tonnage",
};

function questionForField(field) {
  const questions = {
    origin: "Quelle est la ville de chargement exacte ?",
    destination: "Quelle est la ville de livraison exacte ?",
    vehicleType: "Quel type de vehicule est requis ?",
    shipmentDate: "Quelle est la date souhaitee pour le transport ?",
    tonnage: "Quel tonnage doit etre transporte ?",
  };

  return questions[field] ?? `Preciser le champ ${field}.`;
}

function countHighRiskAlerts(alerts = []) {
  return alerts.filter((alert) => alert.severity === "high").length;
}

function buildRiskScore({ intakeDraft, validatedRequest, reconciliation }) {
  let score = 100;
  const hasValidatedRequest = Boolean(validatedRequest?.isValid);

  if (hasValidatedRequest) {
    score -= (validatedRequest?.missingFields?.length ?? 0) * 10;
  } else {
    score -= (intakeDraft?.missingFields?.length ?? 0) * 12;
    score -= countHighRiskAlerts(intakeDraft?.alerts) * 15;
    score -= (intakeDraft?.alerts?.length ?? 0) * 5;
    score -= (validatedRequest?.missingFields?.length ?? 0) * 10;
  }

  if (reconciliation?.status === "a_verifier") {
    score -= 18;
  }

  if (reconciliation?.status === "incoherent") {
    score -= 38;
  }

  score = Math.max(0, Math.min(100, score));

  if (score >= 80) {
    return { score, label: "Faible risque", tone: "success" };
  }

  if (score >= 55) {
    return { score, label: "A verifier", tone: "warning" };
  }

  return { score, label: "Risque eleve", tone: "danger" };
}

function buildSummary({ intakeDraft, validatedRequest, decisionSupport, selectedMatch, proofDraft, reconciliation }) {
  const summary = [];

  if (validatedRequest?.isValid) {
    summary.push(
      `${validatedRequest.origin} -> ${validatedRequest.destination}, ${validatedRequest.tonnage} t, ${vehicleLabels[validatedRequest.vehicleType] ?? validatedRequest.vehicleType}, ${formatDate(validatedRequest.shipmentDate)}.`
    );
  } else if (intakeDraft) {
    summary.push(
      `Demande encore incomplete: ${(intakeDraft.missingFields ?? []).map((field) => FIELD_LABELS[field] ?? field).join(", ") || "aucun champ critique manquant"}.`
    );
  } else {
    summary.push("Aucune demande client analysee pour le moment.");
  }

  if (decisionSupport?.compatibleMatches?.length) {
    summary.push(
      `${decisionSupport.compatibleMatches.length} option(s) compatibles; meilleure recommandation: ${selectedMatch?.carrier.company ?? decisionSupport.compatibleMatches[0].carrier.company}.`
    );
  }

  if (selectedMatch) {
    summary.push(
      `Prix indicatif ${formatMoney(selectedMatch.estimatedPrice)}; gain carbone potentiel ${Math.round(selectedMatch.estimatedCarbonSaving)} kg CO2e.`
    );
  }

  if (proofDraft) {
    const status = reconciliation?.status ?? "a_verifier";
    summary.push(`Preuve de livraison analysee: statut ${status}.`);
  }

  return summary;
}

function buildQuestions(intakeDraft, validatedRequest) {
  const missing = validatedRequest?.missingFields?.length
    ? validatedRequest.missingFields
    : intakeDraft?.missingFields ?? [];

  return missing.map((field) => questionForField(field));
}

function buildRecommendation(selectedMatch) {
  if (!selectedMatch) {
    return [
      "Aucune recommandation transporteur exploitable tant que la demande n'est pas validee.",
      "Le copilote attend les champs critiques avant de proposer une option au chargeur.",
    ];
  }

  return [
    `${selectedMatch.carrier.company} est propose en priorite avec un score de ${selectedMatch.score}/100.`,
    `Les raisons principales sont: ${selectedMatch.reasons.slice(0, 4).join(", ")}.`,
    selectedMatch.carrier.returnAdvantage
      ? "Le retour compatible renforce la proposition cout/carbone."
      : "Aucun retour compatible fort n'est confirme; la recommandation reste basee sur compatibilite et fiabilite.",
  ];
}

function buildCustomerMessage({ validatedRequest, selectedMatch, reconciliation }) {
  if (!validatedRequest?.isValid) {
    return "Bonjour, il nous manque encore des informations critiques pour qualifier votre demande. Merci de preciser l'origine, la destination, la date, le tonnage et le type de vehicule afin que nous puissions proposer une option fiable.";
  }

  if (!selectedMatch) {
    return `Bonjour, votre demande ${validatedRequest.origin} -> ${validatedRequest.destination} a ete structuree, mais aucune option compatible n'est encore disponible dans la flotte de demonstration. Nous vous proposons de verifier le type de vehicule, le tonnage ou la date souhaitee.`;
  }

  const reconciliationNote =
    reconciliation?.status === "incoherent"
      ? "La preuve de livraison presente toutefois des incoherences a verifier avant cloture."
      : reconciliation?.status === "a_verifier"
        ? "La preuve de livraison demande une verification manuelle."
        : "La preuve de livraison ne presente pas d'incoherence critique dans le scenario actuel.";

  return `Bonjour, votre demande ${validatedRequest.origin} -> ${validatedRequest.destination} pour ${validatedRequest.tonnage} t est qualifiee. L'option recommandee est ${selectedMatch.carrier.company}, avec un prix indicatif de ${formatMoney(selectedMatch.estimatedPrice)} et une disponibilite ${selectedMatch.eta}. ${reconciliationNote}`;
}

function buildBusinessImpact({ intakeDraft, validatedRequest, decisionSupport, selectedMatch, reconciliation }) {
  const missingCount = intakeDraft?.missingFields?.length ?? 0;
  const alertCount = intakeDraft?.alerts?.length ?? 0;
  const manualMinutes = 18;
  const assistedMinutes = validatedRequest?.isValid ? 5 : 8;
  const savedMinutes = intakeDraft ? Math.max(0, manualMinutes - assistedMinutes) : 0;
  const price = decisionSupport?.price;

  const documentRisk =
    reconciliation?.status === "incoherent"
      ? "Blocage documentaire"
      : reconciliation?.status === "a_verifier"
        ? "Verification requise"
        : reconciliation
          ? "Controle OK"
          : "Non analyse";

  const nextAction = !validatedRequest?.isValid
    ? "Completer la demande"
    : !selectedMatch
      ? "Reviser le besoin"
      : reconciliation?.status === "incoherent"
        ? "Ouvrir un controle"
        : `Proposer ${selectedMatch.carrier.company}`;

  return [
    {
      label: "Temps operationnel estime",
      value: intakeDraft ? `${savedMinutes} min gagnees` : "-",
      note: "Hypothese demo: 18 min en traitement manuel contre 5 a 8 min avec le copilote.",
    },
    {
      label: "Qualite de la demande",
      value: `${missingCount + alertCount} signal(aux)`,
      note: `${missingCount} champ(s) critique(s) manquant(s), ${alertCount} alerte(s) d'ambiguite.`,
    },
    {
      label: "Impact cout",
      value: price ? `${formatMoney(price.minimum)} - ${formatMoney(price.maximum)}` : "-",
      note: selectedMatch
        ? `Option retenue estimee a ${formatMoney(selectedMatch.estimatedPrice)}.`
        : "Fourchette disponible apres validation et matching.",
    },
    {
      label: "Risque documentaire",
      value: documentRisk,
      note: reconciliation
        ? `${reconciliation.alerts.length} alerte(s) apres controle de la preuve de livraison.`
        : "A analyser apres reception du texte OCR ou du document.",
    },
    {
      label: "Prochaine action",
      value: nextAction,
      note: "Action operationnelle proposee par le copilote pour reduire le temps de coordination.",
    },
  ];
}

function buildAiPosture() {
  return [
    {
      label: "Mode actuel",
      value: "Fallback offline-first",
      note: "Regles locales, lexiques metier, scoring et synthese locale garantissent une demo stable sans cle API.",
    },
    {
      label: "Valeur IA",
      value: "Decision support",
      note: "Comprendre, questionner, classer, expliquer, controler et produire un message client.",
    },
    {
      label: "Garde-fous",
      value: "Human-in-the-loop",
      note: "L'IA ne conclut pas un transport et ne remplace pas la validation humaine.",
    },
    {
      label: "Mode IA reelle",
      value: "LLM/OCR optionnels",
      note: "Le serveur demo peut brancher un LLM pour l'intake/copilote et Tesseract pour l'OCR image.",
    },
  ];
}

export function buildCopilotReport(payload) {
  const {
    intakeDraft,
    validatedRequest,
    decisionSupport,
    selectedCarrier,
    proofDraft,
    reconciliation,
  } = payload;

  const selectedMatch =
    decisionSupport?.compatibleMatches?.find((match) => match.carrierId === selectedCarrier?.id) ??
    decisionSupport?.compatibleMatches?.[0] ??
    null;

  const risk = buildRiskScore({ intakeDraft, validatedRequest, reconciliation });
  const questions = buildQuestions(intakeDraft, validatedRequest);

  return {
    mode: "offline-first",
    provider: "local-copilot",
    risk,
    summary: buildSummary({ intakeDraft, validatedRequest, decisionSupport, selectedMatch, proofDraft, reconciliation }),
    questions,
    recommendation: buildRecommendation(selectedMatch),
    customerMessage: buildCustomerMessage({ validatedRequest, selectedMatch, reconciliation }),
    businessImpact: buildBusinessImpact({ intakeDraft, validatedRequest, decisionSupport, selectedMatch, reconciliation }),
    aiPosture: buildAiPosture(),
    investorProof: [
      `${intakeDraft ? 7 - (intakeDraft.missingFields?.length ?? 0) : 0}/7 champs detectes ou completes.`,
      `${decisionSupport?.compatibleMatches?.length ?? 0} transporteurs compatibles dans la flotte demo.`,
      `${reconciliation?.alerts?.length ?? 0} alerte(s) documentaire(s) apres reconciliation.`,
      `Urgence traitee: ${urgencyLabels[validatedRequest?.urgency] ?? "A confirmer"}.`,
    ],
  };
}
