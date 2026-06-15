import assert from "node:assert/strict";

import { buildCopilotReport } from "./copilot.mjs";
import { samplePodTexts, sampleRawMessages } from "./data.mjs";
import { parseProofOfDelivery, reconcileProofWithRequest } from "./document-parser.mjs";
import { buildEvaluationSummary, intakeEvaluationCases } from "./evaluation.mjs";
import { buildShipmentRequest, parseShipmentIntake } from "./intake-parser.mjs";
import { analyzeShipmentRequest } from "./matching-engine.mjs";
import { normalizeShipmentText } from "./ai-adapter.mjs";
import { normalizeAiCopilotReport, normalizeAiIntakeDraft } from "./server.mjs";

function testIntakeExtraction() {
  const draft = parseShipmentIntake(sampleRawMessages.complete);
  assert.equal(draft.origin, "Agadir");
  assert.equal(draft.destination, "Casablanca");
  assert.equal(draft.vehicleType, "frigorifique");
  assert.equal(draft.tonnage, 14);
  assert.equal(draft.shipmentDate, "2026-04-13");
  assert.equal(draft.missingFields.length, 0);
}

function testIncompleteExtraction() {
  const draft = parseShipmentIntake(sampleRawMessages.incomplete);
  assert.equal(draft.origin, "Casablanca");
  assert.ok(draft.missingFields.includes("destination"));
  assert.ok(draft.missingFields.includes("tonnage"));
  assert.ok(!draft.missingFields.includes("origin"));
}

function testNaturalOriginPhraseExtraction() {
  const draft = parseShipmentIntake(
    "Besoin d'un camion bache au depart de Casablanca pour des palettes industrielles cette semaine."
  );

  assert.equal(draft.origin, "Casablanca");
  assert.ok(!draft.missingFields.includes("origin"));
  assert.ok(draft.missingFields.includes("destination"));
}

function testAmbiguousExtraction() {
  const draft = parseShipmentIntake(sampleRawMessages.ambiguous);
  assert.equal(draft.vehicleType, null);
  assert.equal(draft.tonnage, null);
  assert.ok(draft.alerts.length >= 2);
}

function testExplicitDateOverridesRelativeDate() {
  const draft = parseShipmentIntake(
    "Besoin demain 2026-04-13 d'un camion frigorifique pour 14 tonnes depart Agadir vers Casablanca."
  );
  assert.equal(draft.shipmentDate, "2026-04-13");
}

function testMatching() {
  const request = buildShipmentRequest(parseShipmentIntake(sampleRawMessages.complete));
  const analysis = analyzeShipmentRequest(request);
  assert.ok(analysis.compatibleMatches.length > 0);
  assert.equal(analysis.compatibleMatches[0].carrier.company, "Atlas Retour");
  assert.ok(analysis.excludedMatches.some((match) => match.blockers.length > 0));
}

function testDocumentReconciliation() {
  const request = buildShipmentRequest(parseShipmentIntake(sampleRawMessages.complete));
  const analysis = analyzeShipmentRequest(request);
  const selectedCarrier = analysis.compatibleMatches[0].carrier;

  const conformProof = parseProofOfDelivery(samplePodTexts.conform);
  const conformCheck = reconcileProofWithRequest(conformProof, request, selectedCarrier);
  assert.equal(conformCheck.status, "conforme");

  const mismatchProof = parseProofOfDelivery(samplePodTexts.mismatch);
  const mismatchCheck = reconcileProofWithRequest(mismatchProof, request, selectedCarrier);
  assert.equal(mismatchCheck.status, "incoherent");
  assert.ok(mismatchCheck.alerts.length >= 2);
}

function testCopilotReport() {
  const intakeDraft = parseShipmentIntake(sampleRawMessages.complete);
  const request = buildShipmentRequest(intakeDraft);
  const analysis = analyzeShipmentRequest(request);
  const selectedCarrier = analysis.compatibleMatches[0].carrier;
  const proofDraft = parseProofOfDelivery(samplePodTexts.conform);
  const reconciliation = reconcileProofWithRequest(proofDraft, request, selectedCarrier);

  const report = buildCopilotReport({
    intakeDraft,
    validatedRequest: request,
    decisionSupport: analysis,
    selectedCarrier,
    proofDraft,
    reconciliation,
  });

  assert.equal(report.risk.tone, "success");
  assert.ok(report.customerMessage.includes(selectedCarrier.company));
  assert.ok(report.businessImpact.some((item) => item.label === "Temps operationnel estime"));
  assert.ok(report.aiPosture.some((item) => item.value === "Human-in-the-loop"));
  assert.ok(report.investorProof.length >= 3);
}

function testCopilotRiskBeforeValidation() {
  const intakeDraft = parseShipmentIntake(sampleRawMessages.incomplete);
  const report = buildCopilotReport({
    intakeDraft,
    validatedRequest: null,
    decisionSupport: null,
    selectedCarrier: null,
    proofDraft: null,
    reconciliation: null,
  });

  assert.equal(report.risk.tone, "danger");
  assert.ok(report.questions.length >= 2);
  assert.ok(report.customerMessage.includes("informations critiques"));
}

function testCopilotRiskAfterManualCorrection() {
  const intakeDraft = parseShipmentIntake(sampleRawMessages.incomplete);
  const correctedRequest = buildShipmentRequest({
    rawText: intakeDraft.rawText,
    origin: "Casablanca",
    destination: "Agadir",
    vehicleType: "bache",
    shipmentDate: "2026-04-20",
    tonnage: 18,
    urgency: "normal",
    cargoDescription: "palettes industrielles",
  });
  const analysis = analyzeShipmentRequest(correctedRequest);
  const selectedCarrier = analysis.compatibleMatches[0].carrier;
  const report = buildCopilotReport({
    intakeDraft,
    validatedRequest: correctedRequest,
    decisionSupport: analysis,
    selectedCarrier,
    proofDraft: null,
    reconciliation: null,
  });

  assert.equal(correctedRequest.isValid, true);
  assert.equal(report.risk.tone, "success");
  assert.equal(selectedCarrier.company, "Souss Express");
  assert.ok(report.businessImpact.some((item) => item.label === "Qualite de la demande" && item.value !== "0 signal(aux)"));
}

function testCopilotRiskAfterIncoherentPod() {
  const intakeDraft = parseShipmentIntake(sampleRawMessages.complete);
  const request = buildShipmentRequest(intakeDraft);
  const analysis = analyzeShipmentRequest(request);
  const selectedCarrier = analysis.compatibleMatches[0].carrier;
  const proofDraft = parseProofOfDelivery(samplePodTexts.mismatch);
  const reconciliation = reconcileProofWithRequest(proofDraft, request, selectedCarrier);
  const report = buildCopilotReport({
    intakeDraft,
    validatedRequest: request,
    decisionSupport: analysis,
    selectedCarrier,
    proofDraft,
    reconciliation,
  });

  assert.equal(reconciliation.status, "incoherent");
  assert.equal(report.risk.tone, "warning");
  assert.ok(report.risk.score < 80);
}

function testEvaluationSummary() {
  const summary = buildEvaluationSummary();
  assert.equal(summary.intake.correctFields, summary.intake.assertedFields);
  assert.equal(summary.documents.correctStatuses, summary.documents.cases);
  assert.ok(intakeEvaluationCases.length >= 10);
  assert.ok(summary.intake.details.length + summary.documents.details.length >= 15);
}

function testAiIntakeNormalization() {
  const fallback = parseShipmentIntake(sampleRawMessages.complete);
  const normalized = normalizeAiIntakeDraft(
    sampleRawMessages.complete,
    {
      origin: "casa",
      destination: "Agadir",
      vehicleType: "frigo",
      shipmentDate: "13/04/2026",
      tonnage: "14",
      cargoDescription: "produits frais",
      urgency: "tres urgent",
      confidenceByField: {
        origin: 0.9,
        destination: 0.8,
        vehicleType: 0.85,
        shipmentDate: 0.8,
        tonnage: 0.9,
      },
      alerts: [{ field: "route", message: "Verifier le sens de la route.", severity: "medium" }],
    },
    fallback
  );

  assert.equal(normalized.origin, "Casablanca");
  assert.equal(normalized.destination, "Agadir");
  assert.equal(normalized.vehicleType, "frigorifique");
  assert.equal(normalized.shipmentDate, "2026-04-13");
  assert.equal(normalized.tonnage, 14);
  assert.equal(normalized.urgency, "critique");
  assert.ok(normalized.alerts.some((alert) => alert.field === "route"));
}

function testAiCopilotNormalization() {
  const fallback = buildCopilotReport({});
  const report = normalizeAiCopilotReport(
    {
      summary: ["Synthese IA"],
      questions: ["Question IA ?"],
      recommendation: ["Raison IA"],
      customerMessage: "Bonjour, message genere par modele.",
    },
    fallback
  );

  assert.equal(report.mode, "real-ai");
  assert.ok(report.provider.includes(":"));
  assert.deepEqual(report.summary, ["Synthese IA"]);
  assert.equal(report.customerMessage, "Bonjour, message genere par modele.");
  assert.ok(report.aiPosture.some((item) => item.value === "LLM reel branche"));
}

async function testBrowserAdapterFallback() {
  const { result, runtime } = await normalizeShipmentText(sampleRawMessages.complete);
  assert.equal(runtime.poweredBy, "local");
  assert.equal(result.origin, "Agadir");
  assert.equal(result.destination, "Casablanca");
}

testIntakeExtraction();
testIncompleteExtraction();
testNaturalOriginPhraseExtraction();
testAmbiguousExtraction();
testExplicitDateOverridesRelativeDate();
testMatching();
testDocumentReconciliation();
testCopilotReport();
testCopilotRiskBeforeValidation();
testCopilotRiskAfterManualCorrection();
testCopilotRiskAfterIncoherentPod();
testEvaluationSummary();
testAiIntakeNormalization();
testAiCopilotNormalization();
await testBrowserAdapterFallback();

console.log("All Tariq.ai POC tests passed.");
