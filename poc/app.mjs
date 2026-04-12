import { AI_RUNTIME_MODE, extractDocumentFields, normalizeShipmentText } from "./ai-adapter.mjs";
import { carriers, samplePodTexts, sampleRawMessages, urgencyLabels, vehicleLabels } from "./data.mjs";
import { parseProofOfDelivery, reconcileProofWithRequest } from "./document-parser.mjs";
import { buildShipmentRequest } from "./intake-parser.mjs";
import { cityLexicon, urgencyLexicon, vehicleLexicon } from "./lexicon.mjs";
import { analyzeShipmentRequest } from "./matching-engine.mjs";
import { loadState, saveState } from "./storage.mjs";
import {
  confidenceMeta,
  formatDate,
  formatMoney,
  manualConfidenceMeta,
} from "./utils.mjs";

const FIELD_CONFIG = [
  { field: "origin", inputId: "structured-origin", badgeId: "confidence-origin" },
  { field: "destination", inputId: "structured-destination", badgeId: "confidence-destination" },
  { field: "vehicleType", inputId: "structured-vehicleType", badgeId: "confidence-vehicleType" },
  { field: "shipmentDate", inputId: "structured-shipmentDate", badgeId: "confidence-shipmentDate" },
  { field: "tonnage", inputId: "structured-tonnage", badgeId: "confidence-tonnage" },
  { field: "urgency", inputId: "structured-urgency", badgeId: "confidence-urgency" },
  { field: "cargoDescription", inputId: "structured-cargoDescription", badgeId: "confidence-cargoDescription" },
];

const state = {
  rawShipmentText: "",
  intakeDraft: null,
  validatedRequest: null,
  decisionSupport: null,
  selectedCarrierId: null,
  podRawText: "",
  proofDraft: null,
  reconciliation: null,
};

const dom = {};

function queryDom() {
  dom.rawShipmentText = document.getElementById("raw-shipment-text");
  dom.structuredForm = document.getElementById("structured-form");
  dom.intakeOverview = document.getElementById("intake-overview");
  dom.intakeAlerts = document.getElementById("intake-alerts");
  dom.missingFields = document.getElementById("missing-fields");
  dom.validationStatus = document.getElementById("validation-status");
  dom.routeSummary = document.getElementById("validated-route-summary");
  dom.priceRange = document.getElementById("price-range");
  dom.priceNote = document.getElementById("price-note");
  dom.carbonSaving = document.getElementById("carbon-saving");
  dom.carbonNote = document.getElementById("carbon-note");
  dom.selectedCarrierName = document.getElementById("selected-carrier-name");
  dom.selectedCarrierNote = document.getElementById("selected-carrier-note");
  dom.matchList = document.getElementById("match-list");
  dom.excludedList = document.getElementById("excluded-list");
  dom.decisionStatus = document.getElementById("decision-status");
  dom.decisionLog = document.getElementById("decision-log");
  dom.kpiStrip = document.getElementById("kpi-strip");
  dom.carrierTableBody = document.getElementById("carrier-table-body");
  dom.ocrText = document.getElementById("ocr-text");
  dom.podFields = document.getElementById("pod-fields");
  dom.podStatus = document.getElementById("pod-status");
  dom.reconciliationStatus = document.getElementById("reconciliation-status");
  dom.reconciliationAlerts = document.getElementById("reconciliation-alerts");
  dom.podFileInput = document.getElementById("pod-file");
  dom.podPreview = document.getElementById("pod-preview");
}

function populateSelect(selectId, values, labelMap = null) {
  const select = document.getElementById(selectId);
  values.forEach((value) => {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = labelMap?.[value] ?? value;
    select.append(option);
  });
}

function readStructuredForm() {
  return {
    rawText: state.rawShipmentText,
    origin: document.getElementById("structured-origin").value,
    destination: document.getElementById("structured-destination").value,
    vehicleType: document.getElementById("structured-vehicleType").value,
    shipmentDate: document.getElementById("structured-shipmentDate").value,
    tonnage: document.getElementById("structured-tonnage").value,
    urgency: document.getElementById("structured-urgency").value,
    cargoDescription: document.getElementById("structured-cargoDescription").value,
  };
}

function writeStructuredForm(values) {
  document.getElementById("structured-origin").value = values.origin || "";
  document.getElementById("structured-destination").value = values.destination || "";
  document.getElementById("structured-vehicleType").value = values.vehicleType || "";
  document.getElementById("structured-shipmentDate").value = values.shipmentDate || "";
  document.getElementById("structured-tonnage").value = values.tonnage ?? "";
  document.getElementById("structured-urgency").value = values.urgency || "";
  document.getElementById("structured-cargoDescription").value = values.cargoDescription || "";
}

function setBanner(node, text, tone = "muted") {
  node.textContent = text;
  node.className = "status-banner";
  node.classList.add(
    tone === "success"
      ? "status-success"
      : tone === "warning"
        ? "status-warning"
        : tone === "danger"
          ? "status-danger"
          : "muted-banner"
  );
}

function renderAlerts(node, alerts, emptyText) {
  node.innerHTML = "";

  if (!alerts?.length) {
    const empty = document.createElement("div");
    empty.className = "status-banner muted-banner";
    empty.textContent = emptyText;
    node.append(empty);
    return;
  }

  alerts.forEach((alert) => {
    const card = document.createElement("article");
    card.className = `alert-card alert-${alert.severity ?? "medium"}`;
    card.innerHTML = `
      <strong>${alert.field || "Alerte"}</strong>
      <p>${alert.message}</p>
    `;
    node.append(card);
  });
}

function renderMissingFields(draft) {
  dom.missingFields.innerHTML = "";

  if (!draft?.missingFields?.length) {
    dom.missingFields.innerHTML = `<span class="chip">Aucun champ critique manquant</span>`;
    return;
  }

  draft.missingFields.forEach((field) => {
    const chip = document.createElement("span");
    chip.className = "chip chip-danger";
    chip.textContent = field;
    dom.missingFields.append(chip);
  });
}

function updateFieldBadges() {
  const draft = state.intakeDraft;
  const values = readStructuredForm();

  FIELD_CONFIG.forEach(({ field, badgeId }) => {
    const badge = document.getElementById(badgeId);
    const draftValue = draft?.[field];
    const currentValue = values[field];

    let meta = confidenceMeta(draft?.confidenceByField?.[field]);

    if (!currentValue) {
      meta = { label: "Manquant", className: "confidence-none" };
    } else if (!draftValue && currentValue) {
      meta = manualConfidenceMeta("added");
    } else if (`${draftValue ?? ""}` !== `${currentValue ?? ""}`) {
      meta = manualConfidenceMeta("revised");
    }

    badge.textContent = meta.label;
    badge.className = `confidence-badge ${meta.className}`;
  });
}

function renderIntakeDraft() {
  const draft = state.intakeDraft;
  if (!draft) {
    setBanner(dom.intakeOverview, "Aucune analyse de message en cours.", "muted");
    renderAlerts(dom.intakeAlerts, [], "Aucune alerte pour le moment.");
    renderMissingFields(null);
    updateFieldBadges();
    return;
  }

  const tone = draft.alerts.length
    ? "warning"
    : draft.missingFields.length
      ? "warning"
      : "success";

  setBanner(
    dom.intakeOverview,
    `Mode IA: ${AI_RUNTIME_MODE}. Champs detectes: ${7 - draft.missingFields.length}/7. Champs critiques manquants: ${draft.missingFields.length}.`,
    tone
  );
  renderAlerts(dom.intakeAlerts, draft.alerts, "Aucune alerte sur le texte brut.");
  renderMissingFields(draft);
  updateFieldBadges();
}

function getSelectedCarrier() {
  if (!state.selectedCarrierId) {
    return null;
  }

  return carriers.find((carrier) => carrier.id === state.selectedCarrierId) ?? null;
}

function renderDecisionEngine() {
  if (!state.validatedRequest?.isValid) {
    dom.routeSummary.className = "route-summary empty-state";
    dom.routeSummary.textContent =
      "Validez une demande structuree pour activer le moteur de matching.";
    dom.matchList.innerHTML = "";
    dom.excludedList.innerHTML = "";
    dom.decisionLog.innerHTML = "";
    dom.priceRange.textContent = "-";
    dom.priceNote.textContent = "";
    dom.carbonSaving.textContent = "-";
    dom.carbonNote.textContent = "";
    dom.selectedCarrierName.textContent = "-";
    dom.selectedCarrierNote.textContent = "";
    setBanner(dom.decisionStatus, "Le moteur de decision est en attente d'une demande validee.", "muted");
    renderKpis();
    return;
  }

  const { validatedRequest, decisionSupport } = state;
  const selectedCarrier = getSelectedCarrier() || decisionSupport.compatibleMatches[0]?.carrier || null;
  const selectedMatch =
    decisionSupport.compatibleMatches.find((match) => match.carrierId === selectedCarrier?.id) ??
    decisionSupport.compatibleMatches[0] ??
    null;

  dom.routeSummary.className = "route-summary";
  dom.routeSummary.innerHTML = `
    <strong>${validatedRequest.origin} -> ${validatedRequest.destination}</strong>
    <span>${vehicleLabels[validatedRequest.vehicleType]} - ${validatedRequest.tonnage} t - ${formatDate(validatedRequest.shipmentDate)}</span>
    <p>${validatedRequest.cargoDescription || "Aucune description marchandise precisee."}</p>
  `;

  dom.priceRange.textContent = `${formatMoney(decisionSupport.price.minimum)} - ${formatMoney(
    decisionSupport.price.maximum
  )}`;
  dom.priceNote.textContent = `${decisionSupport.price.summary} - urgence ${validatedRequest.urgency}`;

  dom.carbonSaving.textContent = selectedMatch
    ? `${Math.round(selectedMatch.estimatedCarbonSaving)} kg CO2e`
    : "-";
  dom.carbonNote.textContent = selectedMatch?.carrier.returnAdvantage
    ? "Hypothese: le transport retenu exploite un retour compatible."
    : "Hypothese conservative sans retour compatible etabli.";

  dom.selectedCarrierName.textContent = selectedCarrier?.company ?? "Aucune option retenue";
  dom.selectedCarrierNote.textContent = selectedMatch
    ? `${selectedMatch.score}/100 - ${selectedMatch.eta}`
    : "Aucun candidat compatible sur cette demande.";

  setBanner(
    dom.decisionStatus,
    decisionSupport.compatibleMatches.length
      ? `${decisionSupport.compatibleMatches.length} transporteurs compatibles. ${decisionSupport.excludedMatches.length} candidats exclus.`
      : "Aucun transporteur compatible. Revoyez la demande ou le corridor.",
    decisionSupport.compatibleMatches.length ? "success" : "danger"
  );

  dom.matchList.innerHTML = decisionSupport.compatibleMatches.length
    ? decisionSupport.compatibleMatches
        .slice(0, 3)
        .map((match, index) => {
          const isSelected = match.carrierId === selectedCarrier?.id;
          return `
            <article class="match-card">
              <div class="match-card-header">
                <h4>#${index + 1} ${match.carrier.company}</h4>
                <span class="match-score">${match.score}/100</span>
              </div>
              <p>${match.carrier.currentCity} - ${vehicleLabels[match.carrier.vehicleType]} - disponibilite ${match.eta}</p>
              <p>Prix indicatif: ${formatMoney(match.estimatedPrice)} • gain carbone potentiel: ${Math.round(
                match.estimatedCarbonSaving
              )} kg CO2e</p>
              <ul class="breakdown-list">
                ${match.scoreBreakdown.map((item) => `<li>${item.label}: +${item.value}</li>`).join("")}
              </ul>
              <div class="chip-row">
                ${match.reasons.map((reason) => `<span class="chip">${reason}</span>`).join("")}
              </div>
              <div class="match-actions">
                ${
                  isSelected
                    ? `<span class="pill pill-selected">Option retenue</span>`
                    : `<button class="ghost-button" data-select-carrier="${match.carrierId}" type="button">Retenir cette option</button>`
                }
              </div>
            </article>
          `;
        })
        .join("")
    : `<article class="match-card"><h4>Aucun resultat</h4><p>Le moteur n'a trouve aucun transporteur compatible.</p></article>`;

  dom.excludedList.innerHTML = decisionSupport.excludedMatches.length
    ? decisionSupport.excludedMatches
        .slice(0, 4)
        .map(
          (match) => `
            <article class="excluded-card">
              <div class="excluded-card-header">
                <h4>${match.carrier.company}</h4>
                <span class="pill pill-soft">Exclu</span>
              </div>
              <p>${match.blockers.join(" • ")}</p>
            </article>
          `
        )
        .join("")
    : `<article class="excluded-card"><h4>Aucun exclu</h4><p>Tous les transporteurs analyses passent les filtres de base.</p></article>`;

  dom.decisionLog.innerHTML = decisionSupport.decisionLog.map((item) => `<li>${item}</li>`).join("");
  renderKpis(selectedMatch);
}

function renderKpis(selectedMatch = null) {
  const compatibleCount = state.decisionSupport?.compatibleMatches.length ?? 0;
  const topMatches = state.decisionSupport?.compatibleMatches.slice(0, 3) ?? [];
  const averageReliability =
    topMatches.reduce((sum, match) => sum + match.carrier.reliability, 0) / (topMatches.length || 1);
  const selectedLabel = selectedMatch?.carrier.returnAdvantage ? "Oui" : selectedMatch ? "Partiel" : "-";

  dom.kpiStrip.innerHTML = `
    <article class="kpi-card">
      <span class="metric-label">Transporteurs compatibles</span>
      <strong>${compatibleCount}</strong>
    </article>
    <article class="kpi-card">
      <span class="metric-label">Fiabilite moyenne top 3</span>
      <strong>${compatibleCount ? `${Math.round(averageReliability)}%` : "-"}</strong>
    </article>
    <article class="kpi-card">
      <span class="metric-label">Option retenue</span>
      <strong>${selectedMatch ? selectedMatch.carrier.company : "-"}</strong>
    </article>
    <article class="kpi-card">
      <span class="metric-label">Retour compatible</span>
      <strong>${selectedLabel}</strong>
    </article>
  `;
}

function renderProofDraft() {
  if (!state.proofDraft) {
    setBanner(dom.podStatus, "Aucune preuve de livraison analysee.", "muted");
    dom.podFields.innerHTML = "";
    setBanner(
      dom.reconciliationStatus,
      "La reconciliation sera disponible apres analyse d'une preuve de livraison.",
      "muted"
    );
    renderAlerts(dom.reconciliationAlerts, [], "Aucune alerte de reconciliation.");
    return;
  }

  setBanner(
    dom.podStatus,
    `Document analyse via ${AI_RUNTIME_MODE}. Champs critiques detectes: ${Object.values(
      state.proofDraft.confidenceByField
    ).filter((value) => value >= 0.8).length}.`,
    "success"
  );

  const fieldEntries = [
    ["Document", "documentNumber"],
    ["Expediteur", "shipper"],
    ["Transporteur", "carrier"],
    ["Origine", "origin"],
    ["Destination", "destination"],
    ["Date", "deliveryDate"],
    ["Quantite", "quantity"],
    ["Statut", "status"],
    ["Observations", "observations"],
  ];

  dom.podFields.innerHTML = fieldEntries
    .map(([label, key]) => {
      const meta = confidenceMeta(state.proofDraft.confidenceByField[key]);
      const value =
        key === "deliveryDate"
          ? formatDate(state.proofDraft[key])
          : key === "quantity"
            ? state.proofDraft[key]
              ? `${state.proofDraft[key]} t`
              : "Non detecte"
            : state.proofDraft[key] || "Non detecte";

      return `
        <article class="field-card">
          <div class="field-card-title">
            <strong>${label}</strong>
            <span class="confidence-badge ${meta.className}">${meta.label}</span>
          </div>
          <p>${value}</p>
        </article>
      `;
    })
    .join("");

  if (!state.reconciliation) {
    setBanner(
      dom.reconciliationStatus,
      "Validez une demande et retenez un transporteur pour comparer ce document.",
      "warning"
    );
    renderAlerts(dom.reconciliationAlerts, [], "Aucune alerte de reconciliation.");
    return;
  }

  const tone =
    state.reconciliation.status === "conforme"
      ? "success"
      : state.reconciliation.status === "incoherent"
        ? "danger"
        : "warning";

  const label =
    state.reconciliation.status === "conforme"
      ? "Document conforme a la demande validee."
      : state.reconciliation.status === "incoherent"
        ? "Document incoherent par rapport a la demande ou au transporteur retenu."
        : "Document a verifier manuellement.";

  setBanner(dom.reconciliationStatus, label, tone);
  renderAlerts(dom.reconciliationAlerts, state.reconciliation.alerts, "Aucune incoherence detectee.");
}

function renderCarrierTable() {
  dom.carrierTableBody.innerHTML = carriers
    .map(
      (carrier) => `
        <tr>
          <td>${carrier.company}</td>
          <td>${carrier.currentCity}</td>
          <td>${vehicleLabels[carrier.vehicleType]}</td>
          <td>${carrier.capacity} t</td>
          <td>${carrier.reliability}%</td>
          <td>${carrier.zones.join(", ")}</td>
        </tr>
      `
    )
    .join("");
}

function persistDemoState() {
  saveState({
    rawShipmentText: state.rawShipmentText,
    manualShipmentValues: readStructuredForm(),
    selectedCarrierId: state.selectedCarrierId,
    podRawText: state.podRawText,
  });
}

async function analyzeRawMessage(text) {
  state.rawShipmentText = text.trim();
  dom.rawShipmentText.value = state.rawShipmentText;

  const { result } = await normalizeShipmentText(state.rawShipmentText);
  state.intakeDraft = result;

  writeStructuredForm({
    ...result,
    urgency: result.urgency || "",
  });

  renderIntakeDraft();
  persistDemoState();
}

function validateStructuredRequest() {
  state.validatedRequest = buildShipmentRequest(readStructuredForm());

  if (!state.validatedRequest.isValid) {
    state.decisionSupport = null;
    state.selectedCarrierId = null;
    setBanner(
      dom.validationStatus,
      `Demande invalide. Champs critiques manquants: ${state.validatedRequest.missingFields.join(", ")}.`,
      "danger"
    );
    renderDecisionEngine();
    persistDemoState();
    return;
  }

  state.decisionSupport = analyzeShipmentRequest(state.validatedRequest);
  state.selectedCarrierId =
    state.selectedCarrierId && state.decisionSupport.compatibleMatches.some((match) => match.carrierId === state.selectedCarrierId)
      ? state.selectedCarrierId
      : state.decisionSupport.bestMatchId;

  setBanner(
    dom.validationStatus,
    "Demande validee manuellement. Le moteur de decision peut maintenant proposer des options.",
    "success"
  );

  refreshReconciliation();
  renderDecisionEngine();
  persistDemoState();
}

async function analyzeProofText(text) {
  state.podRawText = text.trim();
  dom.ocrText.value = state.podRawText;

  const { result } = await extractDocumentFields(state.podRawText);
  state.proofDraft = result;
  refreshReconciliation();
  renderProofDraft();
  persistDemoState();
}

function refreshReconciliation() {
  state.reconciliation = state.proofDraft
    ? reconcileProofWithRequest(state.proofDraft, state.validatedRequest, getSelectedCarrier())
    : null;
}

function restoreState() {
  const saved = loadState();
  if (!saved) {
    return false;
  }

  state.rawShipmentText = saved.rawShipmentText || "";
  state.podRawText = saved.podRawText || "";

  return { ...saved };
}

async function loadInitialScenario() {
  const saved = restoreState();
  if (!saved) {
    await analyzeRawMessage(sampleRawMessages.complete);
    validateStructuredRequest();
    await analyzeProofText(samplePodTexts.conform);
    return;
  }

  await analyzeRawMessage(saved.rawShipmentText || sampleRawMessages.complete);
  if (saved.manualShipmentValues) {
    writeStructuredForm(saved.manualShipmentValues);
    updateFieldBadges();
  }

  validateStructuredRequest();
  state.selectedCarrierId = saved.selectedCarrierId || state.selectedCarrierId;
  renderDecisionEngine();

  if (saved.podRawText) {
    await analyzeProofText(saved.podRawText);
  } else {
    await analyzeProofText(samplePodTexts.conform);
  }
}

function handleFilePreview(event) {
  const [file] = event.target.files ?? [];

  if (!file) {
    dom.podPreview.textContent =
      "Aucun fichier image charge. Le POC reste demonstrable sans OCR image.";
    return;
  }

  if (!file.type.startsWith("image/")) {
    dom.podPreview.textContent = `Fichier charge: ${file.name}. Ajoutez un texte OCR brut pour une vraie extraction.`;
    return;
  }

  const reader = new FileReader();
  reader.onload = () => {
    dom.podPreview.innerHTML = `<img src="${reader.result}" alt="Apercu de la preuve de livraison" />`;
  };
  reader.readAsDataURL(file);
}

function bindEvents() {
  document.getElementById("analyze-raw-message").addEventListener("click", () => {
    analyzeRawMessage(dom.rawShipmentText.value);
  });

  document.getElementById("sample-complete-message").addEventListener("click", () => {
    analyzeRawMessage(sampleRawMessages.complete);
  });

  document.getElementById("sample-incomplete-message").addEventListener("click", () => {
    analyzeRawMessage(sampleRawMessages.incomplete);
  });

  document.getElementById("sample-ambiguous-message").addEventListener("click", () => {
    analyzeRawMessage(sampleRawMessages.ambiguous);
  });

  dom.structuredForm.addEventListener("submit", (event) => {
    event.preventDefault();
    validateStructuredRequest();
  });

  dom.structuredForm.addEventListener("input", () => {
    updateFieldBadges();
    persistDemoState();
  });

  document.getElementById("restore-saved-state").addEventListener("click", () => {
    loadInitialScenario();
  });

  document.getElementById("parse-pod").addEventListener("click", () => {
    analyzeProofText(dom.ocrText.value);
  });

  document.getElementById("sample-pod-conform").addEventListener("click", () => {
    analyzeProofText(samplePodTexts.conform);
  });

  document.getElementById("sample-pod-mismatch").addEventListener("click", () => {
    analyzeProofText(samplePodTexts.mismatch);
  });

  dom.podFileInput.addEventListener("change", handleFilePreview);

  dom.matchList.addEventListener("click", (event) => {
    const button = event.target.closest("[data-select-carrier]");
    if (!button) {
      return;
    }

    state.selectedCarrierId = button.dataset.selectCarrier;
    refreshReconciliation();
    renderDecisionEngine();
    renderProofDraft();
    persistDemoState();
  });
}

export async function bootstrapApp() {
  queryDom();
  populateSelect("structured-origin", cityLexicon.options);
  populateSelect("structured-destination", cityLexicon.options);
  populateSelect("structured-vehicleType", vehicleLexicon.options, vehicleLabels);
  populateSelect("structured-urgency", urgencyLexicon.options, urgencyLabels);
  renderCarrierTable();
  bindEvents();
  await loadInitialScenario();
  renderIntakeDraft();
  renderDecisionEngine();
  renderProofDraft();
}
