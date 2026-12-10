/**
 * Exam mode (task 39.14): a practice set answered under a timer, with nothing shown until
 * the whole set is submitted, then the score, the time and a curve of the scores
 * LibreMedicine's users would be expected to get on the same questions.
 *
 * The curve comes from the Elo ratings (lib/difficulty/elo.ts): each person's chance on
 * each question is expectedCorrect(their rating, the question's rating, its guessing
 * floor). One person's possible scores then follow a Poisson binomial distribution
 * (independent questions with different chances), and the curve is the average of
 * those distributions over everyone, so it shows how likely each score is for a
 * LibreMedicine user picked at random.
 *
 * Pure, so it's tested without a browser or database.
 */
import { USER_START, expectedCorrect, type UserRating } from "@/lib/difficulty/elo";
import type { OptionLetter } from "@/lib/questions/types";

/** First answers a person needs before their rating counts towards the curve. */
export const EXAM_MIN_ANSWERS = 5;
/** People (with enough answers) needed before the curve is said to mean something. */
export const EXAM_ENOUGH_PEOPLE = 30;

export const NOT_ENOUGH_PEOPLE_NOTE =
  "There aren't yet enough people using LibreMedicine for this curve to mean much: it's an estimate from a small " +
  "number of answers, and will settle as more people practise.";

/** The chance of each possible score, 0 to n, for independent questions with these chances. */
export function poissonBinomial(chances: number[]): number[] {
  let dist = [1];
  for (const p of chances) {
    const next = new Array<number>(dist.length + 1).fill(0);
    for (let k = 0; k < dist.length; k++) {
      next[k] += dist[k] * (1 - p);
      next[k + 1] += dist[k] * p;
    }
    dist = next;
  }
  return dist;
}

export type ExamQuestionRating = { rating: number; guess: number };

/**
 * The average score distribution over people with at least EXAM_MIN_ANSWERS answers.
 * With nobody yet, a single newcomer (rating USER_START) stands in, so there's always a curve.
 */
export function expectedScoreCurve(
  users: UserRating[],
  questions: ExamQuestionRating[],
): { curve: number[]; people: number } {
  const counted = users.filter((u) => u.answers >= EXAM_MIN_ANSWERS).map((u) => u.rating);
  const ratings = counted.length > 0 ? counted : [USER_START];
  const curve = new Array<number>(questions.length + 1).fill(0);
  for (const rating of ratings) {
    const dist = poissonBinomial(questions.map((q) => expectedCorrect(rating, q.rating, q.guess)));
    for (let k = 0; k < dist.length; k++) curve[k] += dist[k] / ratings.length;
  }
  return { curve, people: counted.length };
}

/** The share (0-100) of expected scores below yours, counting a tie as half. */
export function percentileOf(curve: number[], score: number): number {
  let below = 0;
  for (let k = 0; k < Math.min(score, curve.length); k++) below += curve[k];
  const tie = curve[score] ?? 0;
  return Math.round(Math.min(100, Math.max(0, (below + tie / 2) * 100)));
}

/** The score most people would be expected to get (the curve's mean), to one decimal place. */
export function expectedMean(curve: number[]): number {
  return Math.round(curve.reduce((sum, p, k) => sum + p * k, 0) * 10) / 10;
}

/** "4 min 05 s", "1 h 02 min", "45 s". */
export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rest = s % 60;
  if (h > 0) return `${h} h ${String(m).padStart(2, "0")} min`;
  if (m > 0) return `${m} min ${String(rest).padStart(2, "0")} s`;
  return `${rest} s`;
}

/** The timer's display: "12:05", or "1:02:05" past an hour. */
export function clockText(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const mm = String(Math.floor((s % 3600) / 60)).padStart(h > 0 ? 2 : 1, "0");
  const ss = String(s % 60).padStart(2, "0");
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

const LETTERS = new Set(["A", "B", "C", "D", "E"]);

/** The choices kept for a session: only known question ids and option letters. */
export function parseExamChoices(raw: unknown, ids: string[]): Record<string, OptionLetter> {
  const choices: Record<string, OptionLetter> = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return choices;
  for (const id of ids) {
    const value = (raw as Record<string, unknown>)[id];
    if (typeof value === "string" && LETTERS.has(value)) choices[id] = value as OptionLetter;
  }
  return choices;
}

/** One question's outcome, shown after submitting. */
export type ExamQuestionResult = {
  id: string;
  chosen: OptionLetter | null;
  chosenText: string | null;
  answer: OptionLetter;
  answerText: string;
  correct: boolean;
};

export type ExamResult = {
  questions: ExamQuestionResult[];
  score: number;
  total: number;
  /** Seconds from the start to submitting; null if the start time wasn't known. */
  seconds: number | null;
  curve: number[];
  /** People whose ratings make up the curve. */
  people: number;
  /** Whether the answers were saved (false in incognito). */
  saved: boolean;
};

/** The results as kept in this browser, so a refresh shows them again (bad data: null). */
export function parseExamResult(raw: unknown): ExamResult | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Partial<ExamResult>;
  if (
    !Array.isArray(r.questions) ||
    !Array.isArray(r.curve) ||
    typeof r.score !== "number" ||
    typeof r.total !== "number" ||
    typeof r.people !== "number" ||
    r.curve.some((p) => typeof p !== "number")
  ) {
    return null;
  }
  return r as ExamResult;
}
