const operations = [
  "Camion frigorifique 14 tonnes Agadir vers Casablanca produits agroalimentaires",
  "Semi bache 20 tonnes Casablanca vers Agadir palettes industrielles",
  "Fourgon 6 tonnes Casablanca vers Rabat livraison urgente",
  "Plateau 18 tonnes Marrakech vers Agadir materiel chantier"
];

function tokenize(text) {
  return new Set(
    text
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .split(/[^a-z0-9]+/)
      .filter(Boolean)
  );
}

function jaccard(left, right) {
  const a = tokenize(left);
  const b = tokenize(right);
  const intersection = [...a].filter((token) => b.has(token)).length;
  const union = new Set([...a, ...b]).size;
  return union ? intersection / union : 0;
}

export function findSimilarOperations(query, limit = 3) {
  return operations
    .map((operation) => ({
      operation,
      score: Number(jaccard(query, operation).toFixed(3))
    }))
    .sort((left, right) => right.score - left.score)
    .slice(0, limit);
}

if (import.meta.url === `file:///${process.argv[1]?.replaceAll("\\", "/")}`) {
  const query = process.argv.slice(2).join(" ") || "frigo 14 tonnes Agadir Casablanca";
  console.log(JSON.stringify(findSimilarOperations(query), null, 2));
}

