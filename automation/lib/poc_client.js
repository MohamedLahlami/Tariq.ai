const { appendJsonLine, paths } = require("./common");

function baseUrl(config) {
  return String(config.POC_API_BASE || "http://127.0.0.1:8012").replace(/\/$/, "");
}

async function callJson(config, endpoint, payload) {
  const response = await fetch(`${baseUrl(config)}${endpoint}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(`poc_http_${response.status}`);
  }

  return response.json();
}

async function checkPocLink(config) {
  try {
    const response = await fetch(baseUrl(config), { method: "GET" });
    return {
      connected: response.ok,
      baseUrl: baseUrl(config),
      status: response.status,
    };
  } catch (error) {
    return {
      connected: false,
      baseUrl: baseUrl(config),
      error: error.message,
    };
  }
}

async function extractIntake(config, rawText) {
  const startedAt = Date.now();
  const payload = await callJson(config, "/api/ai/intake", { rawText });
  await appendJsonLine(paths.events, {
    at: new Date().toISOString(),
    level: "info",
    label: "poc:intake",
    provider: payload.provider || "unknown",
    fallback: Boolean(payload.fallback),
    duration_ms: Date.now() - startedAt,
  });

  return {
    draft: payload.result || payload.draft || payload,
    runtime: {
      source: "poc_http",
      provider: payload.provider || "unknown",
      model: payload.model || "",
      fallback: Boolean(payload.fallback),
      reason: payload.reason || "",
    },
  };
}

async function generateCopilot(config, context, fallback = null) {
  const payload = await callJson(config, "/api/ai/copilot", { context, fallback });
  return {
    report: payload.result || payload,
    runtime: {
      source: "poc_http",
      provider: payload.provider || "unknown",
      model: payload.model || "",
      fallback: Boolean(payload.fallback),
      reason: payload.reason || "",
    },
  };
}

module.exports = {
  checkPocLink,
  extractIntake,
  generateCopilot,
};
