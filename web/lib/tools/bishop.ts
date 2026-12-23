/**
 * Bishop's score scorer and practice cases for /resources/bishop (task 43.3).
 *
 * Status: draft-needs-clinical-review. Five findings on vaginal examination before induction
 * of labour. The original score uses effacement; the modified score, common in the UK, uses
 * cervical length instead. Cut-offs for "favourable" differ between sources.
 * References: needs-reference (to be added by a clinical reviewer).
 */

import { pick, seededRandom, shuffled } from "./random";

export const BISHOP_STATUS = "draft-needs-clinical-review";

/** "modified" scores cervical length; "original" scores effacement. */
export type BishopVersion = "modified" | "original";
export type BishopItemId = "dilatation" | "cervix" | "station" | "consistency" | "position";
export type BishopPoints = Record<BishopItemId, number>;

export type BishopItem = {
  id: BishopItemId;
  name: string;
  /** What earns 0, 1, 2 (and 3, for the first three). */
  options: string[];
};

export function bishopItems(version: BishopVersion): BishopItem[] {
  return [
    { id: "dilatation", name: "Dilatation", options: ["Closed", "1 to 2 cm", "3 to 4 cm", "5 cm or more"] },
    version === "modified"
      ? {
          id: "cervix",
          name: "Cervical length",
          options: ["More than 3 cm", "2 to 3 cm", "1 to 2 cm", "Less than 1 cm"],
        }
      : { id: "cervix", name: "Effacement", options: ["0 to 30%", "40 to 50%", "60 to 70%", "80% or more"] },
    { id: "station", name: "Station of the head", options: ["−3", "−2", "−1 or 0", "+1 or +2"] },
    { id: "consistency", name: "Consistency", options: ["Firm", "Medium", "Soft"] },
    { id: "position", name: "Position", options: ["Posterior", "Mid", "Anterior"] },
  ];
}

export const BISHOP_MAX = 13;

export function bishopTotal(points: BishopPoints): number {
  return points.dilatation + points.cervix + points.station + points.consistency + points.position;
}

/** What a total means for induction. */
export function bishopMeaning(total: number): { favourable: boolean; text: string } {
  return total > 6
    ? {
        favourable: true,
        text: "Above 6 is a favourable cervix: induction can usually go straight to breaking the waters or oxytocin. Some sources use 8 as the cut-off.",
      }
    : {
        favourable: false,
        text: "6 or less is an unfavourable cervix: it usually needs ripening first (for example with a prostaglandin or a balloon catheter).",
      };
}

// ---------- Points from findings, for practice cases ----------

export const dilatationPoints = (cm: number) => (cm < 1 ? 0 : cm <= 2 ? 1 : cm <= 4 ? 2 : 3);
export const lengthPoints = (cm: number) => (cm > 3 ? 0 : cm >= 2 ? 1 : cm >= 1 ? 2 : 3);
export const effacementPoints = (pct: number) => (pct <= 30 ? 0 : pct <= 50 ? 1 : pct <= 70 ? 2 : 3);
export const stationPoints = (station: number) => (station <= -3 ? 0 : station === -2 ? 1 : station <= 0 ? 2 : 3);

const CONSISTENCY = ["firm", "medium", "soft"] as const;
const POSITION = ["posterior", "mid-position", "anterior"] as const;

export type BishopCase = { version: BishopVersion; text: string; points: BishopPoints; total: number };

const station = (s: number) => (s === 0 ? "0" : s > 0 ? `+${s}` : `−${-s}`);

/**
 * Make a practice case. Values sit clearly inside a band (no 2 cm lengths, which could be
 * scored either way), and each case leans towards favourable or unfavourable so both come up.
 */
export function makeBishopCase(seed: number, version: BishopVersion = "modified"): BishopCase {
  const r = seededRandom(seed);
  const ripe = r() < 0.5;
  const dil = ripe ? pick(r, [2, 3, 4, 5]) : pick(r, [0, 0, 1, 2]);
  const len = ripe ? pick(r, [0.5, 1.5, 2.5]) : pick(r, [4, 3.5, 2.5]);
  const eff = ripe ? pick(r, [50, 60, 70, 80, 90]) : pick(r, [10, 20, 30, 40, 50]);
  const st = ripe ? pick(r, [-2, -1, 0, 1]) : pick(r, [-3, -3, -2, -1]);
  const cons = ripe ? pick(r, [1, 2, 2]) : pick(r, [0, 0, 1, 2]);
  const pos = ripe ? pick(r, [1, 2, 2]) : pick(r, [0, 0, 1]);
  const points: BishopPoints = {
    dilatation: dilatationPoints(dil),
    cervix: version === "modified" ? lengthPoints(len) : effacementPoints(eff),
    station: stationPoints(st),
    consistency: cons,
    position: pos,
  };
  const findings = shuffled(r, [
    dil === 0 ? "closed" : `${dil} cm dilated`,
    version === "modified" ? `${len} cm long` : `${eff}% effaced`,
    CONSISTENCY[cons],
    POSITION[pos],
  ]);
  const weeks = pick(r, [39, 40, 41, 41, 42]);
  const who = pick(r, ["first pregnancy", "second pregnancy", "third pregnancy"]);
  const reason = weeks >= 41 ? "for a prolonged pregnancy" : pick(r, ["for pre-eclampsia", "for gestational diabetes", "for a baby that is small for its age"]);
  const text =
    `A woman at ${weeks} weeks in her ${who} is being assessed for induction ${reason}. ` +
    `On vaginal examination the cervix is ${findings.join(", ")}, and the head is at station ${station(st)}.`;
  return { version, text, points, total: bishopTotal(points) };
}
