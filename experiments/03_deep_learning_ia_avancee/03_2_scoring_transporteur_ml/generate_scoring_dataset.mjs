import fs from "node:fs";

function random(seed) {
  const x = Math.sin(seed) * 10000;
  return x - Math.floor(x);
}

function buildRow(index) {
  const distanceKm = 120 + Math.round(random(index + 1) * 650);
  const vehicleMatch = random(index + 2) > 0.25 ? 1 : 0;
  const delayRatio = Number((0.7 + random(index + 3) * 0.8).toFixed(2));
  const punctuality = Number((0.65 + random(index + 4) * 0.34).toFixed(2));
  const emptyReturnRate = Number((random(index + 5) * 0.5).toFixed(2));
  const highSeason = random(index + 6) > 0.6 ? 1 : 0;

  const score =
    vehicleMatch * 0.3 +
    punctuality * 0.3 +
    (1 - emptyReturnRate) * 0.2 +
    Math.max(0, 1 - Math.abs(1 - delayRatio)) * 0.15 +
    (distanceKm < 500 ? 0.05 : 0) -
    highSeason * 0.03;

  return {
    operation_id: `op_${String(index + 1).padStart(5, "0")}`,
    distance_km: distanceKm,
    vehicle_match: vehicleMatch,
    delay_ratio: delayRatio,
    punctuality,
    empty_return_rate: emptyReturnRate,
    high_season: highSeason,
    target_score: Number(Math.max(0, Math.min(1, score)).toFixed(3))
  };
}

const count = Number(process.argv[2] ?? 200);
const output = new URL("./synthetic_scoring_dataset.jsonl", import.meta.url);
const lines = Array.from({ length: count }, (_, index) => JSON.stringify(buildRow(index)));

fs.writeFileSync(output, `${lines.join("\n")}\n`, "utf8");
console.log(`Dataset scoring genere: ${output.pathname} (${count} lignes)`);

