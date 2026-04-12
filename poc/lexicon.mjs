import { escapeRegex, normalizeKey, uniqueValues } from "./utils.mjs";

function createLexicon(dictionary) {
  const aliasMap = new Map();

  Object.entries(dictionary).forEach(([canonical, aliases]) => {
    [canonical, ...aliases].forEach((alias) => {
      aliasMap.set(normalizeKey(alias), canonical);
    });
  });

  const aliases = [...aliasMap.keys()].sort((left, right) => right.length - left.length);
  const pattern = aliases.map((alias) => escapeRegex(alias)).join("|");

  function canonicalize(value = "") {
    return aliasMap.get(normalizeKey(value)) ?? null;
  }

  function collectMatches(text = "") {
    const normalized = normalizeKey(text);
    const matches = [];

    aliases.forEach((alias) => {
      const regex = new RegExp(`(^|\\b)${escapeRegex(alias)}(?=$|\\b)`, "g");
      let result = regex.exec(normalized);

      while (result) {
        matches.push({
          alias,
          canonical: aliasMap.get(alias),
          index: result.index,
        });
        result = regex.exec(normalized);
      }
    });

    return matches.sort((left, right) => left.index - right.index);
  }

  function uniqueCanonicals(text = "") {
    return uniqueValues(collectMatches(text).map((match) => match.canonical));
  }

  return {
    options: Object.keys(dictionary),
    pattern,
    canonicalize,
    collectMatches,
    uniqueCanonicals,
  };
}

export const cityLexicon = createLexicon({
  Casablanca: ["casa"],
  Agadir: [],
  Marrakech: ["marrakesh"],
  Kenitra: ["kenitra", "kinitra"],
  Tanger: ["tangier"],
  Fes: ["fes"],
  Rabat: [],
  Berkane: [],
});

export const vehicleLexicon = createLexicon({
  bache: ["camion bache", "semi bache", "semi remorque bachee", "tautliner", "bachee"],
  frigorifique: ["frigo", "camion frigo", "reefer", "frigorifique"],
  plateau: ["camion plateau", "plateau"],
  fourgon: ["camion fourgon", "fourgon", "van"],
});

export const urgencyLexicon = createLexicon({
  normal: ["standard", "sans urgence"],
  urgent: ["urgent", "urgence"],
  critique: ["critique", "immediat", "tres urgent"],
});

export const cargoHints = [
  "palette",
  "palettes",
  "produit",
  "produits",
  "agroalimentaire",
  "agro",
  "carton",
  "cartons",
  "bobine",
  "bobines",
  "poisson",
  "frais",
  "fraise",
  "tomate",
  "marchandise",
  "chargement",
  "colis",
  "materiaux",
];
