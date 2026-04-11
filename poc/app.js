const carriers = [
  {
    id: "TRK-001",
    company: "Atlas Retour",
    currentCity: "Agadir",
    vehicleType: "frigorifique",
    capacity: 18,
    reliability: 96,
    rating: 4.8,
    zones: ["Agadir", "Casablanca", "Marrakech"],
    returnAdvantage: true,
    availability: "11/04 18:00",
  },
  {
    id: "TRK-002",
    company: "Souss Express",
    currentCity: "Casablanca",
    vehicleType: "bache",
    capacity: 22,
    reliability: 91,
    rating: 4.5,
    zones: ["Casablanca", "Agadir", "Kenitra"],
    returnAdvantage: false,
    availability: "12/04 07:30",
  },
  {
    id: "TRK-003",
    company: "Maghreb Plateau",
    currentCity: "Marrakech",
    vehicleType: "plateau",
    capacity: 20,
    reliability: 88,
    rating: 4.2,
    zones: ["Marrakech", "Agadir", "Casablanca", "Fes"],
    returnAdvantage: true,
    availability: "12/04 05:00",
  },
  {
    id: "TRK-004",
    company: "Casa Fourgon Service",
    currentCity: "Casablanca",
    vehicleType: "fourgon",
    capacity: 8,
    reliability: 93,
    rating: 4.6,
    zones: ["Casablanca", "Rabat", "Kenitra", "Tanger"],
    returnAdvantage: false,
    availability: "11/04 14:00",
  },
  {
    id: "TRK-005",
    company: "Nord Sud Logistics",
    currentCity: "Kenitra",
    vehicleType: "bache",
    capacity: 15,
    reliability: 89,
    rating: 4.1,
    zones: ["Kenitra", "Casablanca", "Agadir", "Tanger"],
    returnAdvantage: true,
    availability: "12/04 10:00",
  },
  {
    id: "TRK-006",
    company: "Froid Atlas",
    currentCity: "Marrakech",
    vehicleType: "frigorifique",
    capacity: 14,
    reliability: 94,
    rating: 4.7,
    zones: ["Marrakech", "Agadir", "Casablanca"],
    returnAdvantage: false,
    availability: "11/04 21:00",
  },
];

const distanceMatrix = {
  "Casablanca|Agadir": 460,
  "Agadir|Casablanca": 460,
  "Casablanca|Marrakech": 240,
  "Marrakech|Casablanca": 240,
  "Casablanca|Kenitra": 140,
  "Kenitra|Casablanca": 140,
  "Casablanca|Tanger": 340,
  "Tanger|Casablanca": 340,
  "Agadir|Marrakech": 250,
  "Marrakech|Agadir": 250,
  "Kenitra|Agadir": 510,
  "Agadir|Kenitra": 510,
  "Fes|Casablanca": 290,
  "Casablanca|Fes": 290,
  "Marrakech|Kenitra": 380,
  "Kenitra|Marrakech": 380,
  "Fes|Agadir": 760,
  "Agadir|Fes": 760,
};

const vehicleLabels = {
  bache: "Semi-remorque bachee",
  frigorifique: "Frigorifique",
  plateau: "Plateau",
  fourgon: "Fourgon",
};

const pricePerKm = {
  bache: 9.8,
  frigorifique: 12.3,
  plateau: 10.6,
  fourgon: 7.4,
};

const urgencyFactor = {
  normal: 1,
  urgent: 1.1,
  critique: 1.18,
};

const sampleRequest = {
  origin: "Agadir",
  destination: "Casablanca",
  vehicleType: "frigorifique",
  tonnage: 14,
  shipmentDate: "2026-04-12",
  urgency: "urgent",
  cargoDescription: "12 palettes de produits agroalimentaires conditionnes pour grande distribution.",
};

const samplePodText = `BON DE LIVRAISON BL-2026-0411
Expediteur: AgriSud Packing
Transporteur: Atlas Retour
Origine: Agadir
Destination: Casablanca
Date de livraison: 11/04/2026 17:30
Quantite: 12 palettes / 14 tonnes
Statut: livre conforme
Observations: document signe et cachete`;

const form = document.getElementById("shipment-form");
const carrierTableBody = document.getElementById("carrier-table-body");
const matchList = document.getElementById("match-list");
const decisionLog = document.getElementById("decision-log");
const routeSummary = document.getElementById("route-summary");
const priceRangeNode = document.getElementById("price-range");
const priceNoteNode = document.getElementById("price-note");
const carbonSavingNode = document.getElementById("carbon-saving");
const carbonNoteNode = document.getElementById("carbon-note");
const topScoreNode = document.getElementById("top-score");
const topScoreNoteNode = document.getElementById("top-score-note");
const kpiStrip = document.getElementById("kpi-strip");
const ocrText = document.getElementById("ocr-text");
const podFields = document.getElementById("pod-fields");
const podFileInput = document.getElementById("pod-file");
const podPreview = document.getElementById("pod-preview");

function setFormValues(values) {
  document.getElementById("origin").value = values.origin;
  document.getElementById("destination").value = values.destination;
  document.getElementById("vehicleType").value = values.vehicleType;
  document.getElementById("tonnage").value = values.tonnage;
  document.getElementById("shipmentDate").value = values.shipmentDate;
  document.getElementById("urgency").value = values.urgency;
  document.getElementById("cargoDescription").value = values.cargoDescription;
}

function getDistance(origin, destination) {
  return distanceMatrix[`${origin}|${destination}`] ?? 320;
}

function formatMoney(value) {
  return `${Math.round(value).toLocaleString("fr-FR")} MAD`;
}

function readRequest() {
  return {
    origin: document.getElementById("origin").value,
    destination: document.getElementById("destination").value,
    vehicleType: document.getElementById("vehicleType").value,
    tonnage: Number(document.getElementById("tonnage").value || 0),
    shipmentDate: document.getElementById("shipmentDate").value,
    urgency: document.getElementById("urgency").value,
    cargoDescription: document.getElementById("cargoDescription").value.trim(),
  };
}

function estimatePrice(request) {
  const distance = getDistance(request.origin, request.destination);
  const baseRate = pricePerKm[request.vehicleType] ?? 9;
  const urgency = urgencyFactor[request.urgency] ?? 1;
  const tonnageFactor = request.tonnage > 15 ? 1.1 : request.tonnage > 10 ? 1.05 : 1;
  const base = distance * baseRate * urgency * tonnageFactor;

  return {
    distance,
    base,
    minimum: base * 0.94,
    maximum: base * 1.08,
    summary: `${distance} km x ${baseRate.toFixed(1)} MAD/km`,
  };
}

function estimateCarbon(distance, hasReturnAdvantage) {
  const baselineEmissionKg = distance * 0.92;
  const savingsRatio = hasReturnAdvantage ? 0.42 : 0.18;
  const savedKg = baselineEmissionKg * savingsRatio;
  return {
    baselineEmissionKg,
    savedKg,
  };
}

function scoreCarrier(request, carrier) {
  const reasons = [];
  let score = 0;

  if (carrier.vehicleType === request.vehicleType) {
    score += 34;
    reasons.push("vehicule parfaitement compatible");
  } else {
    reasons.push("type de vehicule non compatible");
    return { carrier, score: 0, reasons, compatible: false };
  }

  if (carrier.capacity >= request.tonnage) {
    score += 18;
    reasons.push(`capacite suffisante (${carrier.capacity} t)`);
  } else {
    reasons.push(`capacite insuffisante (${carrier.capacity} t)`);
    return { carrier, score: 0, reasons, compatible: false };
  }

  if (carrier.currentCity === request.origin) {
    score += 16;
    reasons.push("camion deja positionne a l'origine");
  } else if (carrier.zones.includes(request.origin)) {
    score += 10;
    reasons.push("transporteur deja actif sur la zone d'origine");
  } else {
    reasons.push("positionnement geographique moins favorable");
  }

  if (carrier.zones.includes(request.destination)) {
    score += 12;
    reasons.push("destination couverte");
  }

  if (carrier.returnAdvantage) {
    score += 9;
    reasons.push("profil favorable pour reduire un retour a vide");
  }

  const reliabilityBonus = Math.round((carrier.reliability - 80) * 0.5);
  score += reliabilityBonus;
  reasons.push(`fiabilite interne ${carrier.reliability}%`);

  const price = estimatePrice(request);
  const carrierPrice = price.base * (carrier.returnAdvantage ? 0.95 : 1.02);

  return {
    carrier,
    score,
    reasons,
    compatible: true,
    estimatedPrice: carrierPrice,
    eta: carrier.availability,
  };
}

function renderCarrierTable() {
  carrierTableBody.innerHTML = carriers
    .map(
      (carrier) => `
        <tr>
          <td>${carrier.company}</td>
          <td>${carrier.currentCity}</td>
          <td>${vehicleLabels[carrier.vehicleType]}</td>
          <td>${carrier.capacity} t</td>
          <td>${carrier.reliability}%</td>
          <td>${carrier.returnAdvantage ? "Oui" : "Non"}</td>
        </tr>
      `
    )
    .join("");
}

function renderDashboard(request) {
  const price = estimatePrice(request);
  const scoredCarriers = carriers
    .map((carrier) => scoreCarrier(request, carrier))
    .filter((item) => item.compatible)
    .sort((a, b) => b.score - a.score);

  const topMatches = scoredCarriers.slice(0, 3);
  const bestMatch = topMatches[0];
  const carbon = estimateCarbon(price.distance, bestMatch?.carrier.returnAdvantage);

  routeSummary.innerHTML = `
    <strong>${request.origin} -> ${request.destination}</strong>
    <span>${vehicleLabels[request.vehicleType]} - ${request.tonnage} t - ${request.shipmentDate || "date a confirmer"}</span>
    <p>${request.cargoDescription || "Aucune description saisie."}</p>
  `;

  priceRangeNode.textContent = `${formatMoney(price.minimum)} - ${formatMoney(price.maximum)}`;
  priceNoteNode.textContent = `${price.summary} - urgence ${request.urgency}`;

  carbonSavingNode.textContent = `${Math.round(carbon.savedKg)} kg CO2e`;
  carbonNoteNode.textContent = bestMatch?.carrier.returnAdvantage
    ? "Hypothese : trajet rapproche d'un retour compatible."
    : "Hypothese conservative sans avantage retour marque.";

  topScoreNode.textContent = bestMatch ? `${bestMatch.score}/100` : "0/100";
  topScoreNoteNode.textContent = bestMatch
    ? `${bestMatch.carrier.company} est la meilleure option actuelle.`
    : "Aucune correspondance exploitable pour cette demande.";

  decisionLog.innerHTML = [
    `Distance de reference retenue : ${price.distance} km.`,
    `La tarification affiche une fourchette pour eviter un faux sentiment de precision.`,
    `Le moteur priorise la compatibilite vehicule/capacite avant tout autre critere.`,
    bestMatch
      ? `Le meilleur score profite de l'historique de fiabilite et du contexte retour a vide.`
      : `Aucun transporteur n'a passe le filtre de compatibilite.`,
  ]
    .map((item) => `<li>${item}</li>`)
    .join("");

  matchList.innerHTML = topMatches.length
    ? topMatches
        .map(
          (match, index) => `
            <article class="match-card">
              <div class="match-card-header">
                <h4>#${index + 1} ${match.carrier.company}</h4>
                <span class="match-score">${match.score}/100</span>
              </div>
              <p>
                ${match.carrier.currentCity} - ${vehicleLabels[match.carrier.vehicleType]} -
                disponibilite ${match.eta}
              </p>
              <p>Prix indicatif lie a ce profil : ${formatMoney(match.estimatedPrice)}</p>
              <div class="chip-row">
                ${match.reasons.map((reason) => `<span class="chip">${reason}</span>`).join("")}
              </div>
            </article>
          `
        )
        .join("")
    : `<article class="match-card"><h4>Aucun resultat</h4><p>Essayez un autre type de vehicule ou un tonnage plus faible.</p></article>`;

  const averageReliability =
    topMatches.reduce((acc, item) => acc + item.carrier.reliability, 0) / (topMatches.length || 1);

  kpiStrip.innerHTML = `
    <article class="kpi-card">
      <span class="metric-label">Transporteurs analyses</span>
      <strong>${scoredCarriers.length}</strong>
    </article>
    <article class="kpi-card">
      <span class="metric-label">Fiabilite moyenne top 3</span>
      <strong>${Math.round(averageReliability)}%</strong>
    </article>
    <article class="kpi-card">
      <span class="metric-label">Budget median estime</span>
      <strong>${formatMoney(price.base)}</strong>
    </article>
    <article class="kpi-card">
      <span class="metric-label">Retour compatible</span>
      <strong>${bestMatch?.carrier.returnAdvantage ? "Oui" : "Partiel"}</strong>
    </article>
  `;
}

function extractPodFields(text) {
  const lines = text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  const findValue = (label) => {
    const line = lines.find((item) => item.toLowerCase().startsWith(label));
    return line ? line.split(":").slice(1).join(":").trim() : "Non detecte";
  };

  const docNumberMatch = text.match(/BL[-\s]?[0-9-]+/i);

  return {
    numero: docNumberMatch ? docNumberMatch[0] : "Non detecte",
    expediteur: findValue("expediteur"),
    transporteur: findValue("transporteur"),
    origine: findValue("origine"),
    destination: findValue("destination"),
    date: findValue("date de livraison"),
    quantite: findValue("quantite"),
    statut: findValue("statut"),
    observations: findValue("observations"),
  };
}

function renderPodFields(fields) {
  podFields.innerHTML = Object.entries(fields)
    .map(
      ([key, value]) => `
        <dt>${key}</dt>
        <dd>${value}</dd>
      `
    )
    .join("");
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  renderDashboard(readRequest());
});

document.getElementById("sample-request").addEventListener("click", () => {
  setFormValues(sampleRequest);
  renderDashboard(sampleRequest);
});

document.getElementById("sample-pod").addEventListener("click", () => {
  ocrText.value = samplePodText;
  renderPodFields(extractPodFields(samplePodText));
});

document.getElementById("parse-pod").addEventListener("click", () => {
  const text = ocrText.value.trim();
  if (!text) {
    renderPodFields({
      numero: "Aucun texte fourni",
      expediteur: "-",
      transporteur: "-",
      origine: "-",
      destination: "-",
      date: "-",
      quantite: "-",
      statut: "-",
      observations: "-",
    });
    return;
  }

  renderPodFields(extractPodFields(text));
});

podFileInput.addEventListener("change", (event) => {
  const [file] = event.target.files ?? [];

  if (!file) {
    podPreview.textContent = "Aucun fichier image charge. Le POC accepte aussi un texte OCR brut.";
    return;
  }

  if (!file.type.startsWith("image/")) {
    podPreview.textContent = `Fichier charge : ${file.name}. Ajoutez un texte OCR brut pour simuler l'extraction.`;
    return;
  }

  const reader = new FileReader();
  reader.onload = () => {
    podPreview.innerHTML = `<img src="${reader.result}" alt="Apercu de la preuve de livraison" />`;
  };
  reader.readAsDataURL(file);
});

renderCarrierTable();
setFormValues(sampleRequest);
renderDashboard(sampleRequest);
renderPodFields(extractPodFields(samplePodText));
