export const vehicleLabels = {
  bache: "Semi-remorque bachee",
  frigorifique: "Frigorifique",
  plateau: "Plateau",
  fourgon: "Fourgon",
};

export const urgencyLabels = {
  normal: "Normal",
  urgent: "Urgent",
  critique: "Critique",
};

export const carriers = [
  {
    id: "TRK-001",
    company: "Atlas Retour",
    currentCity: "Agadir",
    vehicleType: "frigorifique",
    capacity: 18,
    reliability: 96,
    rating: 4.8,
    zones: ["Agadir", "Casablanca", "Marrakech"],
    preferredCorridors: ["Agadir|Casablanca", "Casablanca|Agadir"],
    returnAdvantage: true,
    availability: "12/04 18:00",
    availabilityRank: 9,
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
    preferredCorridors: ["Casablanca|Agadir", "Kenitra|Casablanca"],
    returnAdvantage: false,
    availability: "13/04 07:30",
    availabilityRank: 7,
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
    preferredCorridors: ["Marrakech|Casablanca", "Agadir|Marrakech"],
    returnAdvantage: true,
    availability: "13/04 05:00",
    availabilityRank: 6,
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
    preferredCorridors: ["Casablanca|Kenitra", "Casablanca|Tanger"],
    returnAdvantage: false,
    availability: "12/04 14:00",
    availabilityRank: 8,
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
    preferredCorridors: ["Kenitra|Casablanca", "Casablanca|Agadir"],
    returnAdvantage: true,
    availability: "13/04 10:00",
    availabilityRank: 5,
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
    preferredCorridors: ["Agadir|Casablanca", "Marrakech|Agadir"],
    returnAdvantage: false,
    availability: "12/04 21:00",
    availabilityRank: 7,
  },
];

export const distanceMatrix = {
  "Casablanca|Agadir": 460,
  "Agadir|Casablanca": 460,
  "Casablanca|Marrakech": 240,
  "Marrakech|Casablanca": 240,
  "Casablanca|Kenitra": 140,
  "Kenitra|Casablanca": 140,
  "Casablanca|Tanger": 340,
  "Tanger|Casablanca": 340,
  "Casablanca|Rabat": 90,
  "Rabat|Casablanca": 90,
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

export const pricePerKm = {
  bache: 9.8,
  frigorifique: 12.3,
  plateau: 10.6,
  fourgon: 7.4,
};

export const urgencyFactor = {
  normal: 1,
  urgent: 1.1,
  critique: 1.18,
};

export const sampleRawMessages = {
  complete:
    "Bonjour team Tariq.ai, besoin demain 2026-04-13 d'un camion frigorifique pour 14 tonnes de produits agroalimentaires. Depart Agadir vers Casablanca, livraison avant 18h. Dossier urgent.",
  incomplete:
    "Besoin d'un camion bache au depart de Casablanca pour des palettes industrielles cette semaine. Merci de rappeler le client rapidement.",
  ambiguous:
    "Hello, il nous faut soit un camion bache soit un frigo pour 10 tonnes ou 14 tonnes. Chargement Casablanca vers Agadir demain, mais peut-etre depart Marrakech si besoin.",
};

export const samplePodTexts = {
  conform: `BON DE LIVRAISON BL-2026-0413
Expediteur: AgriSud Packing
Transporteur: Atlas Retour
Origine: Agadir
Destination: Casablanca
Date de livraison: 13/04/2026
Quantite: 14 tonnes
Statut: livre conforme
Observations: cachet client et signature presents`,
  mismatch: `BON DE LIVRAISON BL-2026-0413X
Expediteur: AgriSud Packing
Transporteur: Souss Express
Origine: Marrakech
Destination: Casablanca
Date de livraison: 16/04/2026
Quantite: 10 tonnes
Statut: livraison partielle
Observations: destination finale modifiee en cours de route`,
};
