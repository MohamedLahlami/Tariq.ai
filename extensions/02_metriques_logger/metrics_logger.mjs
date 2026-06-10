import fs from "node:fs";

export function appendMetric(metric, outputPath = "metrics.jsonl") {
  const entry = {
    timestamp: new Date().toISOString(),
    ...metric
  };

  fs.appendFileSync(outputPath, `${JSON.stringify(entry)}\n`, "utf8");
  return entry;
}

export function buildMetric(name, value, context = {}) {
  return {
    name,
    value,
    context
  };
}

export function extractionCompleteness(parsedDraft, expectedFields = 7) {
  const extracted = Object.entries(parsedDraft)
    .filter(([key, value]) => key !== "rawText" && value !== null && value !== undefined && value !== "")
    .length;

  return Math.min(1, Number((extracted / expectedFields).toFixed(3)));
}

export function ambiguityDetected(parsedDraft) {
  return Array.isArray(parsedDraft.alerts) && parsedDraft.alerts.length > 0 ? 1 : 0;
}

export function averageMatchScore(matches) {
  if (!matches.length) {
    return 0;
  }

  const total = matches.reduce((sum, match) => sum + Number(match.score ?? 0), 0);
  return Number((total / matches.length).toFixed(2));
}

export function podCoherenceRate(reconciliationResults) {
  if (!reconciliationResults.length) {
    return 0;
  }

  const coherent = reconciliationResults.filter((item) => item.status === "ok" || item.coherent).length;
  return Number((coherent / reconciliationResults.length).toFixed(3));
}

export function createTimer() {
  const startedAt = performance.now();

  return {
    stop() {
      return Math.round(performance.now() - startedAt);
    }
  };
}

