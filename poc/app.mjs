import {
  AI_RUNTIME_MODE,
  extractDocumentFields,
  extractTextFromDocumentImage,
  generateCopilotReport,
  normalizeShipmentText,
} from "./ai-adapter.mjs";
import { buildCopilotReport } from "./copilot.mjs";
import { carriers, samplePodTexts, sampleRawMessages, urgencyLabels, vehicleLabels } from "./data.mjs";
import { parseProofOfDelivery, reconcileProofWithRequest } from "./document-parser.mjs";
import { buildEvaluationSummary } from "./evaluation.mjs";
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

const FLOW_STEPS = [
  { id: "intake", label: "Demande" },
  { id: "validation", label: "Validation" },
  { id: "decision", label: "Decision" },
  { id: "pod", label: "Preuve" },
  { id: "summary", label: "Synthese" },
];

const state = {
  flowStep: "home",
  maxFlowIndex: 0,
  rawShipmentText: "",
  intakeDraft: null,
  validatedRequest: null,
  decisionSupport: null,
  selectedCarrierId: null,
  podRawText: "",
  proofDraft: null,
  reconciliation: null,
  copilotReport: null,
  intakeRuntime: null,
  documentRuntime: null,
  ocrRuntime: null,
  intakeAnalysisToken: 0,
  copilotSignature: "",
  copilotRenderToken: 0,
};

const dom = {};
const emptyPodPreviewText = "Aucun fichier image charge. La version pilote reste demonstrable sans OCR image.";

function queryDom() {
  dom.homeScreen = document.getElementById("home-screen");
  dom.flowShell = document.getElementById("flow-shell");
  dom.flowPages = Array.from(document.querySelectorAll("[data-flow-step]"));
  dom.flowStepButtons = Array.from(document.querySelectorAll("[data-flow-target]"));
  dom.flowBack = document.getElementById("flow-back");
  dom.flowNext = document.getElementById("flow-next");
  dom.flowStatus = document.getElementById("flow-status");
  dom.supportSection = document.getElementById("support-section");
  dom.toggleSupport = document.getElementById("toggle-support");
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
  dom.copilotStatus = document.getElementById("copilot-status");
  dom.copilotSummary = document.getElementById("copilot-summary");
  dom.copilotQuestions = document.getElementById("copilot-questions");
  dom.copilotRecommendation = document.getElementById("copilot-recommendation");
  dom.copilotMessage = document.getElementById("copilot-message");
  dom.impactGrid = document.getElementById("impact-grid");
  dom.aiPostureGrid = document.getElementById("ai-posture-grid");
  dom.copilotProof = document.getElementById("copilot-proof");
  dom.evaluationStrip = document.getElementById("evaluation-strip");
  dom.evaluationDetails = document.getElementById("evaluation-details");
  dom.ocrText = document.getElementById("ocr-text");
  dom.podFields = document.getElementById("pod-fields");
  dom.podStatus = document.getElementById("pod-status");
  dom.reconciliationStatus = document.getElementById("reconciliation-status");
  dom.reconciliationAlerts = document.getElementById("reconciliation-alerts");
  dom.podFileInput = document.getElementById("pod-file");
  dom.podPreview = document.getElementById("pod-preview");
}

function refreshCopilotReport() {
  return {
    intakeDraft: state.intakeDraft,
    validatedRequest: state.validatedRequest,
    decisionSupport: state.decisionSupport,
    selectedCarrier: getSelectedCarrier(),
    proofDraft: state.proofDraft,
    reconciliation: state.reconciliation,
  };
}

function runtimeLabel(runtime) {
  if (!runtime) {
    return AI_RUNTIME_MODE === "offline-first" ? "mode local" : AI_RUNTIME_MODE;
  }

  const mode = runtime.mode === "offline-first" ? "mode local" : runtime.mode;

  if (runtime.model) {
    return `${mode} (${runtime.provider}:${runtime.model})`;
  }

  return `${mode} (${runtime.provider})`;
}

function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function copilotSignature(payload) {
  return JSON.stringify({
    rawText: payload.intakeDraft?.rawText ?? "",
    validatedRequest: payload.validatedRequest,
    selectedCarrierId: payload.selectedCarrier?.id ?? "",
    proofText: payload.proofDraft?.rawText ?? "",
    reconciliationStatus: payload.reconciliation?.status ?? "",
    reconciliationAlerts: payload.reconciliation?.alerts ?? [],
  });
}

function paintCopilotReport(report) {
  state.copilotReport = report;

  setBanner(
    dom.copilotStatus,
    `Copilote IA ${report.provider}. Score de confiance operationnelle: ${report.risk.score}/100 - ${report.risk.label}.`,
    report.risk.tone
  );

  dom.copilotSummary.innerHTML = report.summary.map((item) => `<li>${item}</li>`).join("");
  dom.copilotQuestions.innerHTML = report.questions.length
    ? report.questions.map((item) => `<li>${item}</li>`).join("")
    : "<li>Aucune question bloquante a poser au client.</li>";
  dom.copilotRecommendation.innerHTML = report.recommendation.map((item) => `<li>${item}</li>`).join("");
  dom.copilotMessage.value = report.customerMessage;
  dom.impactGrid.innerHTML = report.businessImpact
    .map(
      (item) => `
        <article class="impact-card">
          <span class="insight-label">${item.label}</span>
          <strong>${item.value}</strong>
          <p>${item.note}</p>
        </article>
      `
    )
    .join("");
  dom.aiPostureGrid.innerHTML = report.aiPosture
    .map(
      (item) => `
        <article class="impact-card">
          <span class="insight-label">${item.label}</span>
          <strong>${item.value}</strong>
          <p>${item.note}</p>
        </article>
      `
    )
    .join("");
  dom.copilotProof.innerHTML = report.investorProof.map((item) => `<span class="chip">${item}</span>`).join("");
}

function invalidateCopilotReport() {
  state.copilotReport = null;
  state.copilotSignature = "";
  state.copilotRenderToken += 1;
}

function renderCopilotReport() {
  const payload = refreshCopilotReport();
  const signature = copilotSignature(payload);

  if (state.copilotReport && state.copilotSignature === signature) {
    paintCopilotReport(state.copilotReport);
    return;
  }

  state.copilotSignature = signature;
  const fallbackReport = buildCopilotReport(payload);
  paintCopilotReport(fallbackReport);

  const renderToken = ++state.copilotRenderToken;
  generateCopilotReport(payload).then((report) => {
    if (renderToken !== state.copilotRenderToken || state.copilotSignature !== signature) {
      return;
    }

    paintCopilotReport(report);
  });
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

function flowStepIndex(stepId = state.flowStep) {
  return FLOW_STEPS.findIndex((step) => step.id === stepId);
}

function isFlowStepUnlocked(stepId) {
  const targetIndex = flowStepIndex(stepId);
  if (targetIndex > state.maxFlowIndex) {
    return false;
  }

  if (stepId === "intake") {
    return true;
  }

  if (stepId === "validation") {
    return Boolean(state.intakeDraft);
  }

  if (stepId === "decision" || stepId === "pod") {
    return Boolean(state.validatedRequest?.isValid);
  }

  if (stepId === "summary") {
    return Boolean(state.proofDraft || state.validatedRequest?.isValid);
  }

  return false;
}

function setSupportVisible(isVisible, shouldScroll = false) {
  if (!dom.supportSection) {
    return;
  }

  dom.supportSection.hidden = !isVisible;

  if (dom.toggleSupport) {
    dom.toggleSupport.textContent = isVisible ? "Masquer le support technique" : "Voir le support technique";
  }

  if (isVisible && shouldScroll) {
    dom.supportSection.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

function setFlowStep(stepId, options = {}) {
  const { force = false, scroll = true } = options;

  if (stepId === "home") {
    state.flowStep = "home";
    setSupportVisible(false);
    renderFlow();
    if (scroll) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
    return true;
  }

  if (!FLOW_STEPS.some((step) => step.id === stepId)) {
    return false;
  }

  const targetIndex = flowStepIndex(stepId);
  if (force) {
    state.maxFlowIndex = Math.max(state.maxFlowIndex, targetIndex);
  }

  if (!force && !isFlowStepUnlocked(stepId)) {
    renderFlow();
    return false;
  }

  state.flowStep = stepId;
  renderFlow();

  if (scroll) {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return true;
}

function currentFlowAction() {
  if (state.flowStep === "intake") {
    if (!state.intakeDraft) {
      return {
        label: "Analyser et continuer",
        disabled: !dom.rawShipmentText.value.trim(),
        run: async () => {
          await analyzeRawMessage(dom.rawShipmentText.value);
          if (state.intakeDraft) {
            setFlowStep("validation", { force: true });
          }
        },
      };
    }

    return {
      label: "Continuer vers validation",
      disabled: false,
      run: () => setFlowStep("validation", { force: true }),
    };
  }

  if (state.flowStep === "validation") {
    return {
      label: state.validatedRequest?.isValid ? "Voir la decision" : "Valider et voir decision",
      disabled: false,
      run: () => {
        validateStructuredRequest();
        if (state.validatedRequest?.isValid) {
          setFlowStep("decision", { force: true });
        }
      },
    };
  }

  if (state.flowStep === "decision") {
    return {
      label: "Controler la preuve",
      disabled: !state.validatedRequest?.isValid,
      run: () => setFlowStep("pod", { force: true }),
    };
  }

  if (state.flowStep === "pod") {
    if (!state.proofDraft) {
      const hasProofText = Boolean(dom.ocrText.value.trim());
      return {
        label: hasProofText ? "Analyser la preuve" : "Utiliser preuve conforme",
        disabled: false,
        run: async () => {
          await analyzeProofText(hasProofText ? dom.ocrText.value : samplePodTexts.conform);
          if (state.proofDraft) {
            setFlowStep("summary", { force: true });
          }
        },
      };
    }

    return {
      label: "Voir la synthese",
      disabled: false,
      run: () => setFlowStep("summary", { force: true }),
    };
  }

  if (state.flowStep === "summary") {
    return {
      label: "Retour accueil",
      disabled: false,
      run: () => setFlowStep("home"),
    };
  }

  return {
    label: "Continuer",
    disabled: true,
    run: () => {},
  };
}

function renderFlow() {
  if (!dom.homeScreen || !dom.flowShell) {
    return;
  }

  const isHome = state.flowStep === "home";
  dom.homeScreen.hidden = !isHome;
  dom.flowShell.hidden = isHome;

  dom.flowPages.forEach((page) => {
    page.hidden = isHome || page.dataset.flowStep !== state.flowStep;
  });

  dom.flowStepButtons.forEach((button) => {
    const targetStep = button.dataset.flowTarget;
    const targetIndex = flowStepIndex(targetStep);
    const currentIndex = flowStepIndex();
    const isActive = targetStep === state.flowStep;
    const isComplete = currentIndex > targetIndex;

    button.disabled = !isFlowStepUnlocked(targetStep);
    button.classList.toggle("is-active", isActive);
    button.classList.toggle("is-complete", isComplete);
    button.setAttribute("aria-current", isActive ? "step" : "false");
  });

  if (isHome) {
    return;
  }

  const currentIndex = flowStepIndex();
  const currentStep = FLOW_STEPS[currentIndex];
  const action = currentFlowAction();

  dom.flowStatus.textContent = `Etape ${currentIndex + 1}/${FLOW_STEPS.length}: ${currentStep.label}`;
  dom.flowBack.disabled = currentIndex <= 0;
  dom.flowNext.textContent = action.label;
  dom.flowNext.disabled = action.disabled;
}

async function goToNextFlowStep() {
  const action = currentFlowAction();
  if (action.disabled) {
    return;
  }

  await action.run();
  renderFlow();
}

function goToPreviousFlowStep() {
  const currentIndex = flowStepIndex();
  if (currentIndex <= 0) {
    setFlowStep("home");
    return;
  }

  setFlowStep(FLOW_STEPS[currentIndex - 1].id, { force: true });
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
    renderFlow();
    return;
  }

  const tone = draft.alerts.length
    ? "warning"
    : draft.missingFields.length
      ? "warning"
      : "success";

  setBanner(
    dom.intakeOverview,
    `Mode IA: ${runtimeLabel(state.intakeRuntime)}. Champs detectes: ${7 - draft.missingFields.length}/7. Champs critiques manquants: ${draft.missingFields.length}.`,
    tone
  );
  renderAlerts(dom.intakeAlerts, draft.alerts, "Aucune alerte sur le texte brut.");
  renderMissingFields(draft);
  updateFieldBadges();
  renderCopilotReport();
  renderFlow();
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
    setBanner(dom.decisionStatus, "Matching en attente: validez une demande structuree.", "muted");
    renderKpis();
    renderCopilotReport();
    renderFlow();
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
              <details class="match-detail">
                <summary>Pourquoi cette option</summary>
                <ul class="breakdown-list">
                  ${match.scoreBreakdown.map((item) => `<li>${item.label}: +${item.value}</li>`).join("")}
                </ul>
              </details>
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
  renderCopilotReport();
  renderFlow();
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
    setBanner(dom.podStatus, "Preuve non analysee.", "muted");
    dom.podFields.innerHTML = "";
    setBanner(
      dom.reconciliationStatus,
      "Reconciliation indisponible: analysez une preuve apres validation de la demande.",
      "muted"
    );
    renderAlerts(dom.reconciliationAlerts, [], "Aucune alerte de reconciliation.");
    renderCopilotReport();
    renderFlow();
    return;
  }

  setBanner(
    dom.podStatus,
    `Document analyse via ${runtimeLabel(state.documentRuntime)}. Champs critiques detectes: ${Object.values(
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
    renderCopilotReport();
    renderFlow();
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
  renderCopilotReport();
  renderFlow();
}

function renderEvaluationEvidence() {
  const evaluation = buildEvaluationSummary();
  dom.evaluationStrip.innerHTML = evaluation.headline
    .map(
      (item) => `
        <article class="kpi-card">
          <span class="metric-label">Preuve demo</span>
          <strong>${item}</strong>
        </article>
      `
    )
    .join("");
  dom.evaluationDetails.innerHTML = [
    ...evaluation.intake.details.map((detail) => ({
      type: "Intake",
      name: detail.name,
      status: `${detail.missingFields.length} manquant(s), ${detail.alertCount} alerte(s)`,
      passed: true,
    })),
    ...evaluation.documents.details.map((detail) => ({
      type: "Document",
      name: detail.name,
      status: `${detail.actualStatus}, ${detail.alertCount} alerte(s)`,
      passed: detail.passed,
    })),
  ]
    .map(
      (detail) => `
        <tr>
          <td>${detail.type}</td>
          <td>${detail.name}</td>
          <td>${detail.status}</td>
          <td><span class="pill ${detail.passed ? "pill-selected" : "pill-soft"}">${detail.passed ? "OK" : "A revoir"}</span></td>
        </tr>
      `
    )
    .join("");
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

function clearPodWorkflow() {
  state.podRawText = "";
  state.proofDraft = null;
  state.reconciliation = null;
  state.documentRuntime = null;
  state.ocrRuntime = null;

  if (dom.ocrText) {
    dom.ocrText.value = "";
  }

  if (dom.podFileInput) {
    dom.podFileInput.value = "";
  }

  if (dom.podPreview) {
    dom.podPreview.textContent = emptyPodPreviewText;
  }
}

function clearValidatedWorkflow() {
  state.validatedRequest = null;
  state.decisionSupport = null;
  state.selectedCarrierId = null;
  clearPodWorkflow();
  invalidateCopilotReport();
  setBanner(dom.validationStatus, "Demande non validee. Corrigez les champs puis validez avant le matching.", "muted");
}

function prepareFreshGuidedFlow() {
  state.intakeAnalysisToken += 1;
  state.rawShipmentText = sampleRawMessages.complete;
  state.intakeDraft = null;
  state.intakeRuntime = null;
  dom.rawShipmentText.value = state.rawShipmentText;
  writeStructuredForm({});
  clearValidatedWorkflow();
  renderIntakeDraft();
  renderDecisionEngine();
  renderProofDraft();
  renderFlow();
}

async function analyzeRawMessage(text) {
  const analysisToken = ++state.intakeAnalysisToken;
  state.rawShipmentText = text.trim();
  dom.rawShipmentText.value = state.rawShipmentText;
  state.intakeDraft = null;
  state.intakeRuntime = null;
  writeStructuredForm({});
  clearValidatedWorkflow();
  setBanner(dom.intakeOverview, "Analyse IA de la demande en cours...", "muted");
  renderAlerts(dom.intakeAlerts, [], "Analyse en cours.");
  renderMissingFields(null);
  updateFieldBadges();
  renderDecisionEngine();
  renderProofDraft();

  const { result, runtime } = await normalizeShipmentText(state.rawShipmentText);
  if (analysisToken !== state.intakeAnalysisToken) {
    return;
  }

  state.intakeDraft = result;
  state.intakeRuntime = runtime;

  writeStructuredForm({
    ...result,
    urgency: result.urgency || "",
  });

  renderIntakeDraft();
  persistDemoState();

  if (state.flowStep === "intake") {
    setFlowStep("validation", { force: true });
  } else {
    renderFlow();
  }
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
    renderFlow();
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

  if (state.flowStep === "validation") {
    setFlowStep("decision", { force: true });
  } else {
    renderFlow();
  }
}

async function analyzeProofText(text) {
  state.podRawText = text.trim();
  dom.ocrText.value = state.podRawText;

  const { result, runtime } = await extractDocumentFields(state.podRawText);
  state.proofDraft = result;
  state.documentRuntime = runtime;
  refreshReconciliation();
  renderProofDraft();
  persistDemoState();

  if (state.flowStep === "pod") {
    setFlowStep("summary", { force: true });
  } else {
    renderFlow();
  }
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

async function runDefenseDemoScenario() {
  await analyzeRawMessage(sampleRawMessages.complete);
  validateStructuredRequest();
  await analyzeProofText(samplePodTexts.conform);
  setFlowStep("summary", { force: true });
}

async function handleFilePreview(event) {
  const [file] = event.target.files ?? [];

  if (!file) {
    dom.podPreview.textContent =
      "Aucun fichier image charge. La version pilote reste demonstrable sans OCR image.";
    return;
  }

  if (!file.type.startsWith("image/")) {
    dom.podPreview.textContent = `Fichier charge: ${file.name}. Ajoutez un texte OCR brut pour une vraie extraction.`;
    return;
  }

  const reader = new FileReader();
  reader.onload = () => {
    dom.podPreview.innerHTML = `
      <img src="${reader.result}" alt="Apercu de la preuve de livraison" />
      <p>OCR local en cours sur ${escapeHtml(file.name)}...</p>
    `;
  };
  reader.readAsDataURL(file);

  const { text, runtime } = await extractTextFromDocumentImage(file);
  state.ocrRuntime = runtime;

  if (!text) {
    dom.podPreview.innerHTML = `
      <span>Fichier charge: ${escapeHtml(file.name)}. ${escapeHtml(runtime.reason ?? "OCR local indisponible.")} Collez un texte OCR brut pour continuer.</span>
    `;
    return;
  }

  dom.podPreview.innerHTML = `
    <span>OCR local ${escapeHtml(runtime.provider)} termine pour ${escapeHtml(file.name)}.</span>
  `;
  await analyzeProofText(text);
}

function bindEvents() {
  document.getElementById("start-flow").addEventListener("click", () => {
    state.maxFlowIndex = 0;
    prepareFreshGuidedFlow();
    setFlowStep("intake", { force: true });
  });

  document.getElementById("home-demo-flow").addEventListener("click", () => {
    runDefenseDemoScenario();
  });

  document.getElementById("flow-home").addEventListener("click", () => {
    setFlowStep("home");
  });

  dom.flowBack.addEventListener("click", goToPreviousFlowStep);
  dom.flowNext.addEventListener("click", goToNextFlowStep);

  dom.flowStepButtons.forEach((button) => {
    button.addEventListener("click", () => {
      setFlowStep(button.dataset.flowTarget);
    });
  });

  dom.toggleSupport.addEventListener("click", () => {
    setSupportVisible(dom.supportSection.hidden, true);
  });

  dom.rawShipmentText.addEventListener("input", renderFlow);
  dom.ocrText.addEventListener("input", renderFlow);

  document.getElementById("analyze-raw-message").addEventListener("click", () => {
    analyzeRawMessage(dom.rawShipmentText.value);
  });

  document.getElementById("sample-complete-message").addEventListener("click", () => {
    analyzeRawMessage(sampleRawMessages.complete);
  });

  document.getElementById("sample-defense-demo").addEventListener("click", () => {
    runDefenseDemoScenario();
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
    renderFlow();
  });
}

export async function bootstrapApp() {
  queryDom();
  populateSelect("structured-origin", cityLexicon.options);
  populateSelect("structured-destination", cityLexicon.options);
  populateSelect("structured-vehicleType", vehicleLexicon.options, vehicleLabels);
  populateSelect("structured-urgency", urgencyLexicon.options, urgencyLabels);
  renderCarrierTable();
  renderEvaluationEvidence();
  bindEvents();
  await loadInitialScenario();
  renderIntakeDraft();
  renderDecisionEngine();
  renderProofDraft();
  renderCopilotReport();
  renderFlow();
}
