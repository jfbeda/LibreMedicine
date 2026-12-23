/**
 * APGAR score scorer and practice cases for /resources/apgar (task 43.2).
 *
 * Status: draft-needs-clinical-review. Five signs, each scored 0, 1 or 2, usually at 1 and
 * 5 minutes after birth. The wording of the criteria differs a little between sources.
 * References: needs-reference (to be added by a clinical reviewer).
 */

import { pick, seededRandom, shuffled, wholeBetween } from "./random";

export const APGAR_STATUS = "draft-needs-clinical-review";

export type ApgarScore = 0 | 1 | 2;
export type ApgarSignId = "appearance" | "pulse" | "grimace" | "activity" | "respiration";
export type ApgarScores = Record<ApgarSignId, ApgarScore>;

export type ApgarSign = {
  id: ApgarSignId;
  /** The letter's word, e.g. "Appearance". */
  name: string;
  /** What is looked at, e.g. "skin colour". */
  what: string;
  /** What earns 0, 1 and 2. */
  criteria: [string, string, string];
};

export const APGAR_SIGNS: ApgarSign[] = [
  {
    id: "appearance",
    name: "Appearance",
    what: "skin colour",
    criteria: ["Blue or pale all over", "Body pink, hands and feet blue", "Pink all over"],
  },
  { id: "pulse", name: "Pulse", what: "heart rate", criteria: ["Absent", "Below 100 a minute", "100 a minute or more"] },
  {
    id: "grimace",
    name: "Grimace",
    what: "response to stimulation",
    criteria: ["No response", "Grimace", "Cries, coughs, sneezes or pulls away"],
  },
  {
    id: "activity",
    name: "Activity",
    what: "muscle tone",
    criteria: ["Limp", "Some bending of the arms and legs", "Active movement"],
  },
  {
    id: "respiration",
    name: "Respiration",
    what: "breathing",
    criteria: ["Not breathing", "Slow or irregular, weak cry", "Breathing well, strong cry"],
  },
];

export function apgarTotal(scores: ApgarScores): number {
  return APGAR_SIGNS.reduce((sum, s) => sum + scores[s.id], 0);
}

/** What a total means, in the usual three bands. */
export function apgarMeaning(total: number): { band: "low" | "moderate" | "reassuring"; text: string } {
  if (total >= 7)
    return { band: "reassuring", text: "7 to 10 is reassuring: the baby is adapting well." };
  if (total >= 4)
    return {
      band: "moderate",
      text: "4 to 6 is moderately low: the baby may need some help, such as stimulation, airway support or breaths.",
    };
  return { band: "low", text: "0 to 3 is low: the baby needs immediate help with resuscitation." };
}

/**
 * A note that goes with every result. The score describes the baby's condition; it isn't
 * what decides whether to start resuscitation, which starts straight away if needed.
 */
export const APGAR_NOTE =
  "The score is usually taken at 1 and 5 minutes, and repeated every 5 minutes while it's below 7. Resuscitation isn't delayed to work out the score.";

/** Ways a practice case describes each sign at each score. Pulse wording includes a rate. */
const DESCRIPTIONS: Record<Exclude<ApgarSignId, "pulse">, [string[], string[], string[]]> = {
  appearance: [
    ["blue all over", "pale all over"],
    ["pink in the body, with blue hands and feet", "pink centrally, but the hands and feet are still bluish"],
    ["pink all over, including the hands and feet", "pink from head to toe"],
  ],
  grimace: [
    ["makes no response when the soles of the feet are flicked", "doesn't react to suction of the nose and mouth"],
    ["grimaces when the soles of the feet are flicked", "screws up the face a little during suction"],
    ["cries and pulls the foot away when the sole is flicked", "coughs and sneezes during suction"],
  ],
  activity: [
    ["is floppy", "lies limp, with arms and legs flat on the bed"],
    ["has some bending of the arms and legs", "has a little flexion of the limbs but moves very little"],
    ["is moving the arms and legs actively", "holds the limbs well flexed and kicks vigorously"],
  ],
  respiration: [
    ["isn't breathing", "has made no breathing effort"],
    ["is breathing slowly and irregularly, with a weak cry", "is gasping occasionally, with a feeble cry"],
    ["is breathing well, with a strong cry", "is crying loudly and breathing regularly"],
  ],
};

function pulseText(r: () => number, score: ApgarScore): string {
  if (score === 0) return "no heartbeat can be heard or felt";
  const rate = score === 1 ? wholeBetween(r, 6, 9) * 10 : wholeBetween(r, 11, 16) * 10;
  return `the heart rate is about ${rate} a minute`;
}

export type ApgarCase = {
  minute: 1 | 5 | 10;
  scores: ApgarScores;
  /** The case as sentences, signs in a shuffled order. */
  text: string;
  total: number;
};

/** Make a practice case: a well, a struggling or a very unwell baby, so every band comes up. */
export function makeApgarCase(seed: number): ApgarCase {
  const r = seededRandom(seed);
  const profile = pick(r, ["well", "well", "moderate", "low"] as const);
  const weights: Record<typeof profile, [number, number]> = {
    // Chance of 2, then of 1 (else 0), for each sign.
    well: [0.8, 0.95],
    moderate: [0.25, 0.8],
    low: [0.05, 0.35],
  };
  const [p2, p1] = weights[profile];
  const scoreOne = (): ApgarScore => {
    const x = r();
    return x < p2 ? 2 : x < p1 ? 1 : 0;
  };
  const scores = Object.fromEntries(APGAR_SIGNS.map((s) => [s.id, scoreOne()])) as ApgarScores;
  const minute = profile === "well" ? pick(r, [1, 5] as const) : pick(r, [1, 5, 10] as const);
  const parts = shuffled(r, APGAR_SIGNS).map((s) =>
    s.id === "pulse" ? pulseText(r, scores.pulse) : `the baby ${pick(r, DESCRIPTIONS[s.id][scores[s.id]])}`,
  );
  // "the baby is blue all over" reads better than "the baby blue all over".
  const fixed = parts.map((p) => p.replace(/^the baby (blue|pale|pink)/, "the baby is $1"));
  const sentence = `${minute} minute${minute === 1 ? "" : "s"} after birth: ${fixed.join("; ")}.`;
  return { minute, scores, text: sentence.charAt(0).toUpperCase() + sentence.slice(1), total: apgarTotal(scores) };
}
