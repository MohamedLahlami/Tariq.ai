import { parseProofOfDelivery } from "./document-parser.mjs";
import { parseShipmentIntake } from "./intake-parser.mjs";
import { buildCopilotReport } from "./copilot.mjs";

export const AI_RUNTIME_MODE = "offline-first";

const API_TIMEOUT_MS = 9000;
const OCR_TIMEOUT_MS = 15000;

function hasBrowserApi() {
  return (
    typeof window !== "undefined" &&
    window.TARIQ_AI_API_ENABLED === true &&
    typeof fetch === "function"
  );
}

function localRuntime(provider = "local-rules", reason = "") {
  return {
    mode: AI_RUNTIME_MODE,
    provider,
    poweredBy: "local",
    reason,
  };
}

function apiRuntime(provider, model = "") {
  return {
    mode: "real-ai",
    provider,
    model,
    poweredBy: "llm",
  };
}

async function postJson(path, payload, timeoutMs = API_TIMEOUT_MS) {
  if (!hasBrowserApi()) {
    return null;
  }

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    if (!response.ok) {
      return null;
    }

    return await response.json();
  } catch {
    return null;
  } finally {
    window.clearTimeout(timeout);
  }
}

function summarizeDecisionSupport(decisionSupport) {
  if (!decisionSupport) {
    return null;
  }

  return {
    price: decisionSupport.price,
    compatibleMatches: decisionSupport.compatibleMatches?.slice(0, 3).map((match) => ({
      carrierId: match.carrierId,
      carrier: match.carrier,
      score: match.score,
      eta: match.eta,
      estimatedPrice: match.estimatedPrice,
      estimatedCarbonSaving: match.estimatedCarbonSaving,
      reasons: match.reasons,
      scoreBreakdown: match.scoreBreakdown,
    })),
    excludedMatches: decisionSupport.excludedMatches?.slice(0, 4).map((match) => ({
      carrier: match.carrier,
      blockers: match.blockers,
    })),
  };
}

function buildCopilotPayload(payload) {
  return {
    intakeDraft: payload.intakeDraft,
    validatedRequest: payload.validatedRequest,
    decisionSupport: summarizeDecisionSupport(payload.decisionSupport),
    selectedCarrier: payload.selectedCarrier,
    proofDraft: payload.proofDraft,
    reconciliation: payload.reconciliation,
  };
}

async function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export async function normalizeShipmentText(rawText) {
  const fallback = parseShipmentIntake(rawText);
  const aiResponse = await postJson("/api/ai/intake", { rawText, fallback });

  if (aiResponse?.result && !aiResponse.fallback) {
    return {
      runtime: apiRuntime(aiResponse.provider ?? "llm", aiResponse.model ?? ""),
      result: aiResponse.result,
      fallback,
    };
  }

  return {
    runtime: localRuntime(aiResponse?.provider ?? "local-rules", aiResponse?.reason ?? "API IA indisponible ou non configuree"),
    result: aiResponse?.result ?? fallback,
  };
}

export async function extractDocumentFields(rawText) {
  return {
    runtime: localRuntime("local-document-parser"),
    result: parseProofOfDelivery(rawText),
  };
}

export async function generateCopilotReport(payload) {
  const fallback = buildCopilotReport(payload);
  const aiResponse = await postJson("/api/ai/copilot", {
    context: buildCopilotPayload(payload),
    fallback,
  });

  if (aiResponse?.result) {
    return {
      ...aiResponse.result,
      fallbackProvider: fallback.provider,
    };
  }

  return fallback;
}

export async function extractTextFromDocumentImage(file) {
  if (!file?.type?.startsWith("image/")) {
    return {
      runtime: localRuntime("manual-ocr", "Le fichier n'est pas une image exploitable par l'OCR local."),
      text: "",
    };
  }

  const dataUrl = await fileToDataUrl(file);
  const ocrResponse = await postJson(
    "/api/ocr/image",
    {
      fileName: file.name,
      mimeType: file.type,
      dataUrl,
    },
    OCR_TIMEOUT_MS
  );

  if (ocrResponse?.text) {
    return {
      runtime: {
        mode: "local-ocr",
        provider: ocrResponse.provider ?? "tesseract",
        poweredBy: "ocr",
      },
      text: ocrResponse.text,
    };
  }

  return {
    runtime: localRuntime("manual-ocr", ocrResponse?.error ?? "OCR local indisponible."),
    text: "",
  };
}
