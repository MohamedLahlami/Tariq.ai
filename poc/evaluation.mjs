import { samplePodTexts, sampleRawMessages } from "./data.mjs";
import { parseProofOfDelivery, reconcileProofWithRequest } from "./document-parser.mjs";
import { buildShipmentRequest, parseShipmentIntake } from "./intake-parser.mjs";
import { analyzeShipmentRequest } from "./matching-engine.mjs";

export const intakeEvaluationCases = [
  {
    name: "demande complete Agadir Casablanca",
    text: sampleRawMessages.complete,
    expected: {
      origin: "Agadir",
      destination: "Casablanca",
      vehicleType: "frigorifique",
      shipmentDate: "2026-04-13",
      tonnage: 14,
    },
  },
  {
    name: "bache Casablanca Agadir",
    text: "Depart Casablanca vers Agadir le 2026-04-20 avec camion bache pour 18 tonnes de palettes industrielles.",
    expected: {
      origin: "Casablanca",
      destination: "Agadir",
      vehicleType: "bache",
      shipmentDate: "2026-04-20",
      tonnage: 18,
    },
  },
  {
    name: "Kenitra Casablanca",
    text: "Origine Kenitra, destination Casablanca, camion bache, 12 tonnes, date 2026-04-14, dossier normal.",
    expected: {
      origin: "Kenitra",
      destination: "Casablanca",
      vehicleType: "bache",
      shipmentDate: "2026-04-14",
      tonnage: 12,
    },
  },
  {
    name: "plateau Marrakech Casablanca",
    text: "Chargement Marrakech livraison Casablanca le 15/04/2026, camion plateau, 16 tonnes de materiaux.",
    expected: {
      origin: "Marrakech",
      destination: "Casablanca",
      vehicleType: "plateau",
      shipmentDate: "2026-04-15",
      tonnage: 16,
    },
  },
  {
    name: "fourgon Casablanca Rabat",
    text: "Besoin urgent: depart Casablanca vers Rabat, fourgon, 6 tonnes de colis, date 2026-04-16.",
    expected: {
      origin: "Casablanca",
      destination: "Rabat",
      vehicleType: "fourgon",
      shipmentDate: "2026-04-16",
      tonnage: 6,
    },
  },
  {
    name: "destination manquante",
    text: "Demande client: depart Agadir, camion frigorifique, 9 tonnes de poisson frais, date 2026-04-18.",
    expectedMissing: ["destination"],
  },
  {
    name: "vehicule manquant",
    text: "Besoin le 2026-04-19 pour 11 tonnes de cartons, depart Casablanca vers Tanger.",
    expectedMissing: ["vehicleType"],
  },
  {
    name: "date manquante",
    text: "Chargement Fes vers Casablanca, camion bache, 13 tonnes de palettes.",
    expectedMissing: ["shipmentDate"],
  },
  {
    name: "route trop ambigue",
    text: "Peut-etre depart Casablanca ou Marrakech vers Agadir ou Kenitra, camion bache, 10 tonnes, date 2026-04-21.",
    expectedMissing: ["origin", "destination"],
    minimumAlerts: 1,
  },
  {
    name: "demande incomplete",
    text: sampleRawMessages.incomplete,
    expectedMissing: ["destination", "tonnage", "shipmentDate"],
  },
  {
    name: "demande contradictoire",
    text: sampleRawMessages.ambiguous,
    expectedMissing: ["vehicleType", "tonnage"],
    minimumAlerts: 2,
  },
];

export function evaluateIntakeCases() {
  let assertedFields = 0;
  let correctFields = 0;
  let expectedMissing = 0;
  let detectedMissing = 0;
  let expectedAlerts = 0;
  let detectedAlerts = 0;

  const details = intakeEvaluationCases.map((testCase) => {
    const draft = parseShipmentIntake(testCase.text);

    Object.entries(testCase.expected ?? {}).forEach(([field, expectedValue]) => {
      assertedFields += 1;
      if (draft[field] === expectedValue) {
        correctFields += 1;
      }
    });

    (testCase.expectedMissing ?? []).forEach((field) => {
      expectedMissing += 1;
      if (draft.missingFields.includes(field)) {
        detectedMissing += 1;
      }
    });

    if (testCase.minimumAlerts) {
      expectedAlerts += testCase.minimumAlerts;
      detectedAlerts += Math.min(draft.alerts.length, testCase.minimumAlerts);
    }

    return {
      name: testCase.name,
      missingFields: draft.missingFields,
      alertCount: draft.alerts.length,
    };
  });

  return {
    assertedFields,
    correctFields,
    expectedMissing,
    detectedMissing,
    expectedAlerts,
    detectedAlerts,
    details,
  };
}

export function evaluateDocumentCases() {
  const request = buildShipmentRequest(parseShipmentIntake(sampleRawMessages.complete));
  const analysis = analyzeShipmentRequest(request);
  const selectedCarrier = analysis.compatibleMatches[0].carrier;
  const cases = [
    {
      name: "preuve conforme",
      text: samplePodTexts.conform,
      expectedStatus: "conforme",
    },
    {
      name: "preuve incoherente",
      text: samplePodTexts.mismatch,
      expectedStatus: "incoherent",
    },
    {
      name: "livraison en retard leger",
      text: `BON DE LIVRAISON BL-2026-0415
Expediteur: AgriSud Packing
Transporteur: Atlas Retour
Origine: Agadir
Destination: Casablanca
Date de livraison: 15/04/2026
Quantite: 14 tonnes
Statut: livre conforme`,
      expectedStatus: "a_verifier",
    },
    {
      name: "transporteur different",
      text: `BON DE LIVRAISON BL-2026-0413
Expediteur: AgriSud Packing
Transporteur: Souss Express
Origine: Agadir
Destination: Casablanca
Date de livraison: 13/04/2026
Quantite: 14 tonnes
Statut: livre conforme`,
      expectedStatus: "incoherent",
    },
    {
      name: "quantite proche toleree",
      text: `BON DE LIVRAISON BL-2026-0413
Expediteur: AgriSud Packing
Transporteur: Atlas Retour
Origine: Agadir
Destination: Casablanca
Date de livraison: 13/04/2026
Quantite: 14.3 tonnes
Statut: livre conforme`,
      expectedStatus: "conforme",
    },
  ];

  const details = cases.map((testCase) => {
    const proof = parseProofOfDelivery(testCase.text);
    const check = reconcileProofWithRequest(proof, request, selectedCarrier);

    return {
      name: testCase.name,
      expectedStatus: testCase.expectedStatus,
      actualStatus: check.status,
      alertCount: check.alerts.length,
      passed: check.status === testCase.expectedStatus,
    };
  });

  const correctStatuses = details.filter((detail) => detail.passed).length;

  return {
    cases: cases.length,
    correctStatuses,
    details,
  };
}

export function buildEvaluationSummary() {
  const intake = evaluateIntakeCases();
  const documents = evaluateDocumentCases();

  return {
    intake,
    documents,
    headline: [
      `Extraction controlee: ${intake.correctFields}/${intake.assertedFields} champs attendus.`,
      `Manques detectes: ${intake.detectedMissing}/${intake.expectedMissing}.`,
      `Controle documentaire: ${documents.correctStatuses}/${documents.cases} statuts attendus.`,
      `Bibliotheque demo: ${intake.details.length + documents.details.length} cas couverts.`,
    ],
  };
}
