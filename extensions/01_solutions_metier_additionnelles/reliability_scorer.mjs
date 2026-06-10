import fs from "node:fs";
import path from "node:path";

const defaultScorePath = new URL("./transporteurs_scores.json", import.meta.url);

export function loadCarrierScores(scorePath = defaultScorePath) {
  const raw = fs.readFileSync(scorePath, "utf8");
  return JSON.parse(raw).transporteurs;
}

export function computeReliabilityScore(profile) {
  const punctuality = Number(profile.ponctualite_historique ?? 0);
  const disputeRate = Number(profile.taux_litige ?? 1);
  const emptyReturnRate = Number(profile.taux_retour_vide ?? 1);

  return Number(
    (
      punctuality * 0.55 +
      (1 - disputeRate) * 0.3 +
      (1 - emptyReturnRate) * 0.15
    ).toFixed(3)
  );
}

export function enrichMatchesWithReliability(matches, scorePath = defaultScorePath) {
  const scores = loadCarrierScores(scorePath);
  const byId = new Map(scores.map((score) => [score.id, score]));

  return matches.map((match) => {
    const external = byId.get(match.carrierId) ?? byId.get(match.carrier?.id);

    if (!external) {
      return {
        ...match,
        externalReliability: null
      };
    }

    const computedScore = computeReliabilityScore(external);
    const reliabilityBonus = Math.round(computedScore * 10);

    return {
      ...match,
      score: match.score + reliabilityBonus,
      externalReliability: {
        ...external,
        computedScore,
        reliabilityBonus
      },
      scoreBreakdown: [
        ...match.scoreBreakdown,
        { label: "Fiabilite externe simulee", value: reliabilityBonus }
      ],
      reasons: [...match.reasons, `Fiabilite externe simulee +${reliabilityBonus}`]
    };
  });
}

export function saveScoreSnapshot(scores, outputFile = "transporteurs_scores.snapshot.json") {
  fs.writeFileSync(
    path.resolve(outputFile),
    JSON.stringify({ generatedAt: new Date().toISOString(), transporteurs: scores }, null, 2),
    "utf8"
  );
}

