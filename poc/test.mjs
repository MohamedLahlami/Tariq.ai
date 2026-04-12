import assert from "node:assert/strict";

import { samplePodTexts, sampleRawMessages } from "./data.mjs";
import { parseProofOfDelivery, reconcileProofWithRequest } from "./document-parser.mjs";
import { buildShipmentRequest, parseShipmentIntake } from "./intake-parser.mjs";
import { analyzeShipmentRequest } from "./matching-engine.mjs";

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
  assert.ok(draft.missingFields.includes("destination"));
  assert.ok(draft.missingFields.includes("tonnage"));
}

function testAmbiguousExtraction() {
  const draft = parseShipmentIntake(sampleRawMessages.ambiguous);
  assert.equal(draft.vehicleType, null);
  assert.equal(draft.tonnage, null);
  assert.ok(draft.alerts.length >= 2);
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

testIntakeExtraction();
testIncompleteExtraction();
testAmbiguousExtraction();
testMatching();
testDocumentReconciliation();

console.log("All Tariq.ai POC tests passed.");
