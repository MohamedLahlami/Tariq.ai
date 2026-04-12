import { parseProofOfDelivery } from "./document-parser.mjs";
import { parseShipmentIntake } from "./intake-parser.mjs";

export const AI_RUNTIME_MODE = "offline-first";

export async function normalizeShipmentText(rawText) {
  return {
    mode: AI_RUNTIME_MODE,
    provider: "local-rules",
    result: parseShipmentIntake(rawText),
  };
}

export async function extractDocumentFields(rawText) {
  return {
    mode: AI_RUNTIME_MODE,
    provider: "local-rules",
    result: parseProofOfDelivery(rawText),
  };
}
