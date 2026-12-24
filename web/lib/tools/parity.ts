/**
 * Gravidity and parity (45.1), in the UK notation G P a+b. Draft, needs clinical review;
 * reference: needs-reference.
 *
 * - Gravida: every pregnancy, including the current one. Twins or triplets are one pregnancy.
 * - Parity a: pregnancies that ended at 24 weeks or later, born alive or stillborn. A
 *   multiple birth counts once. The current pregnancy doesn't count until it's delivered.
 * - Parity b: pregnancies that ended before 24 weeks (miscarriage, ectopic, termination,
 *   molar pregnancy).
 *
 * Conventions differ for a live birth before 24 weeks (some count it in a) and for multiple
 * births (some count each baby). Practice cases avoid the first; the explanation says so
 * for the second, and the calculator notes both.
 */
import { pick, seededRandom, wholeBetween } from "./random";

export const PARITY_WEEKS = 24;

export type Outcome = "live-birth" | "stillbirth" | "miscarriage" | "termination" | "ectopic" | "molar";

export const OUTCOME_TEXT: Record<Outcome, string> = {
  "live-birth": "Live birth",
  stillbirth: "Stillbirth",
  miscarriage: "Miscarriage",
  termination: "Termination of pregnancy",
  ectopic: "Ectopic pregnancy",
  molar: "Molar pregnancy",
};

/** Outcomes where a baby is born, so twins and triplets make sense. */
export const isBirth = (o: Outcome) => o === "live-birth" || o === "stillbirth";

export type PastPregnancy = { outcome: Outcome; weeks: number; babies: 1 | 2 | 3 };

export type ParityHistory = {
  /** Weeks of the current pregnancy, or null if not pregnant now. */
  currentWeeks: number | null;
  past: PastPregnancy[];
};

export type ParityResult = { gravida: number; a: number; b: number };

/** Which part of parity a past pregnancy counts in. */
export const parityPart = (p: PastPregnancy): "a" | "b" => (p.weeks >= PARITY_WEEKS ? "a" : "b");

export function countParity(h: ParityHistory): ParityResult {
  const a = h.past.filter((p) => parityPart(p) === "a").length;
  return { gravida: h.past.length + (h.currentWeeks === null ? 0 : 1), a, b: h.past.length - a };
}

/** How people write it: G3 P1+1. */
export const formatParity = (r: ParityResult) => `G${r.gravida} P${r.a}+${r.b}`;

/** Why a past pregnancy counts where it does: one line for the explanation table. */
export function explainPregnancy(p: PastPregnancy): string {
  const part = parityPart(p);
  const multiple = p.babies > 1 ? ` ${p.babies === 2 ? "Twins" : "Triplets"} count as one pregnancy and one birth.` : "";
  if (part === "a") {
    return `One pregnancy, and in the first number of parity: it ended at ${PARITY_WEEKS} weeks or later${
      p.outcome === "stillbirth" ? " (a stillbirth counts the same as a live birth)" : ""
    }.${multiple}`;
  }
  const note =
    p.outcome === "live-birth" ? " Some count a live birth before 24 weeks in the first number instead; check your local convention." : "";
  return `One pregnancy, and in the second number of parity: it ended before ${PARITY_WEEKS} weeks.${multiple}${note}`;
}

export const CURRENT_EXPLANATION = "Counts in gravida only: it isn't in parity until the baby is born.";

/** A past pregnancy as a sentence fragment for a case: "twins born at 34 weeks". */
export function describePregnancy(p: PastPregnancy): string {
  switch (p.outcome) {
    case "live-birth":
      return p.babies === 1
        ? `a baby born at ${p.weeks} weeks`
        : `${p.babies === 2 ? "twins" : "triplets"} born at ${p.weeks} weeks`;
    case "stillbirth":
      return p.babies === 1 ? `a stillbirth at ${p.weeks} weeks` : `stillborn twins at ${p.weeks} weeks`;
    case "miscarriage":
      return `a miscarriage at ${p.weeks} weeks`;
    case "termination":
      return `a termination of pregnancy at ${p.weeks} weeks`;
    case "ectopic":
      return `an ectopic pregnancy treated at ${p.weeks} weeks`;
    case "molar":
      return `a molar pregnancy found at ${p.weeks} weeks`;
  }
}

// ---------- Practice cases ----------

export type ParityCase = {
  history: ParityHistory;
  answer: ParityResult;
  /** The history in words, one line per pregnancy, oldest first. */
  intro: string;
  lines: string[];
};

/** Past pregnancies by how often they come up; gestations stay well clear of 24 weeks. */
function makePregnancy(r: () => number): PastPregnancy {
  const roll = r();
  if (roll < 0.5) {
    const preterm = r() < 0.2;
    const twins = r() < 0.1;
    const weeks = twins ? wholeBetween(r, 32, 37) : preterm ? wholeBetween(r, 27, 36) : wholeBetween(r, 37, 41);
    return { outcome: "live-birth", weeks, babies: twins ? 2 : 1 };
  }
  if (roll < 0.55) return { outcome: "stillbirth", weeks: wholeBetween(r, 26, 39), babies: 1 };
  if (roll < 0.8) {
    const late = r() < 0.15;
    return { outcome: "miscarriage", weeks: late ? wholeBetween(r, 14, 21) : wholeBetween(r, 6, 12), babies: 1 };
  }
  if (roll < 0.9) return { outcome: "termination", weeks: wholeBetween(r, 6, 18), babies: 1 };
  if (roll < 0.97) return { outcome: "ectopic", weeks: wholeBetween(r, 6, 9), babies: 1 };
  return { outcome: "molar", weeks: wholeBetween(r, 8, 13), babies: 1 };
}

export function makeParityCase(seed: number): ParityCase {
  const r = seededRandom(seed);
  const pregnant = r() < 0.7;
  const count = pregnant ? wholeBetween(r, 0, 4) : wholeBetween(r, 1, 5);
  const past = Array.from({ length: count }, () => makePregnancy(r));
  const currentWeeks = pregnant ? pick(r, [wholeBetween(r, 6, 14), wholeBetween(r, 15, 30), wholeBetween(r, 31, 41)]) : null;
  const history: ParityHistory = { currentWeeks, past };
  const age = wholeBetween(r, 20 + count * 2, 42);
  const intro = pregnant
    ? `A ${age}-year-old is ${currentWeeks} weeks pregnant. ` +
      (count === 0 ? "This is her first pregnancy." : "Before this, she has had:")
    : `A ${age}-year-old is not pregnant now. She has had:`;
  return {
    history,
    answer: countParity(history),
    intro,
    lines: past.map(describePregnancy),
  };
}
