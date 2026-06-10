import { analyzeShipmentRequest } from "../../poc/matching-engine.mjs";

const PILOT_CORRIDORS = new Set(["Casablanca|Agadir", "Agadir|Casablanca"]);

export function isPilotCorridor(request) {
  return PILOT_CORRIDORS.has(`${request.origin}|${request.destination}`);
}

export function analyzeWithPilotCorridor(request) {
  const result = analyzeShipmentRequest(request);

  if (!isPilotCorridor(request)) {
    return {
      ...result,
      corridorPilot: {
        active: false,
        reason: "Demande hors corridor pilote Casablanca-Agadir."
      }
    };
  }

  const boostedMatches = result.compatibleMatches
    .map((match) => {
      const corridorKey = `${request.origin}|${request.destination}`;
      const preferred = match.carrier.preferredCorridors.includes(corridorKey);
      const corridorBonus = preferred ? 12 : 4;

      return {
        ...match,
        score: match.score + corridorBonus,
        scoreBreakdown: [
          ...match.scoreBreakdown,
          { label: "Bonus corridor pilote", value: corridorBonus }
        ],
        reasons: [...match.reasons, `Bonus corridor pilote +${corridorBonus}`]
      };
    })
    .sort((left, right) => right.score - left.score);

  return {
    ...result,
    compatibleMatches: boostedMatches,
    bestMatchId: boostedMatches[0]?.carrierId ?? null,
    corridorPilot: {
      active: true,
      corridor: `${request.origin}|${request.destination}`,
      note: "Priorisation appliquee par wrapper externe, sans modifier le moteur principal."
    }
  };
}

