import fs from "node:fs";

const cities = ["Casablanca", "Agadir", "Marrakech", "Rabat"];
const vehicles = ["camion bache", "camion frigorifique", "plateau", "fourgon"];
const cargo = ["palettes industrielles", "produits agroalimentaires", "pieces auto", "textile"];

function pick(items, index) {
  return items[index % items.length];
}

function buildExample(index) {
  const origin = pick(cities, index);
  const destination = pick(cities.filter((city) => city !== origin), index + 1);
  const vehicle = pick(vehicles, index + 2);
  const tonnage = 8 + (index % 12);
  const product = pick(cargo, index + 3);
  const text = `Besoin demain ${vehicle} pour ${tonnage} tonnes de ${product}, depart ${origin} vers ${destination}.`;

  return {
    id: `ner_${String(index + 1).padStart(4, "0")}`,
    text,
    entities: [
      { label: "TYPE_VEHICULE", value: vehicle },
      { label: "TONNAGE", value: `${tonnage} tonnes` },
      { label: "VILLE_DEPART", value: origin },
      { label: "VILLE_ARRIVEE", value: destination },
      { label: "DATE_CHARGEMENT", value: "demain" }
    ]
  };
}

const count = Number(process.argv[2] ?? 50);
const output = new URL("./synthetic_ner_dataset.jsonl", import.meta.url);
const lines = Array.from({ length: count }, (_, index) => JSON.stringify(buildExample(index)));

fs.writeFileSync(output, `${lines.join("\n")}\n`, "utf8");
console.log(`Dataset NER genere: ${output.pathname} (${count} exemples)`);

