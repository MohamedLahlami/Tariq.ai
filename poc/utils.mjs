export function normalizeText(value = "") {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

export function normalizeKey(value = "") {
  return normalizeText(value).replace(/[^a-z0-9:/.\-\s]/g, " ").replace(/\s+/g, " ").trim();
}

export function collapseWhitespace(value = "") {
  return value.replace(/\s+/g, " ").trim();
}

export function escapeRegex(value = "") {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function uniqueValues(values = []) {
  return [...new Set(values)];
}

export function formatMoney(value) {
  if (!Number.isFinite(value)) {
    return "-";
  }

  return `${Math.round(value).toLocaleString("fr-FR")} MAD`;
}

export function formatDate(isoDate) {
  if (!isoDate) {
    return "A confirmer";
  }

  const [year, month, day] = isoDate.split("-");
  if (!year || !month || !day) {
    return isoDate;
  }

  return `${day}/${month}/${year}`;
}

export function confidenceMeta(confidence) {
  if (!Number.isFinite(confidence)) {
    return { label: "Manquant", className: "confidence-none" };
  }

  if (confidence >= 0.85) {
    return { label: "Elevee", className: "confidence-high" };
  }

  if (confidence >= 0.6) {
    return { label: "Moyenne", className: "confidence-medium" };
  }

  if (confidence > 0) {
    return { label: "Faible", className: "confidence-low" };
  }

  return { label: "Manquant", className: "confidence-none" };
}

export function manualConfidenceMeta(mode) {
  if (mode === "added") {
    return { label: "Ajoute", className: "confidence-revised" };
  }

  if (mode === "revised") {
    return { label: "Revise", className: "confidence-revised" };
  }

  return { label: "Manquant", className: "confidence-none" };
}

export function parseDecimal(value) {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }

  const normalized = String(value).replace(",", ".").trim();
  if (!normalized) {
    return null;
  }

  const parsed = Number.parseFloat(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}

export function dateDiffInDays(left, right) {
  if (!left || !right) {
    return null;
  }

  const leftDate = new Date(`${left}T00:00:00Z`);
  const rightDate = new Date(`${right}T00:00:00Z`);
  const diff = leftDate.getTime() - rightDate.getTime();
  return Math.round(diff / (1000 * 60 * 60 * 24));
}

export function addDays(isoDate, days) {
  const base = new Date(`${isoDate}T00:00:00Z`);
  base.setUTCDate(base.getUTCDate() + days);
  return base.toISOString().slice(0, 10);
}
