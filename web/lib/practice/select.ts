import { rankQuestions, weightedShuffle } from "@/lib/quality/ranking";
import { qualityScore, type RatingStats } from "@/lib/quality/wilson";
import { estimateOf, type Question } from "@/lib/questions/types";
import { ANY_EXAM, matchesExam, parseExamChoice } from "@/lib/questions/details";

export const PRACTICE_FILTERS = ["any", "high-ranking", "unanswered", "wrong"] as const;
export type PracticeFilter = (typeof PRACTICE_FILTERS)[number];

export const PRACTICE_SIZES = [5, 10, 20, 50] as const;
/** The most questions in one session: any custom number below 1,000 (55.1, the owner's choice). */
export const MAX_SESSION = 999;

/** "High-ranking" means a quality score (Wilson lower bound, 0-1) of at least this. */
export const HIGH_RANKING_MIN_SCORE = 0.5;

/** How several ticked tags combine (task 23.3): questions with any of them, or with all of them. */
export type TagMatch = "any" | "all";

/** True if a question's tags match the chosen tags (no chosen tags = every question). */
export function matchesTags(tags: string[], chosen: string[], match: TagMatch): boolean {
  if (chosen.length === 0) return true;
  return match === "all" ? chosen.every((t) => tags.includes(t)) : chosen.some((t) => tags.includes(t));
}

export type PracticeOptions = {
  topics: string[]; // empty = all topics
  match: TagMatch;
  filter: PracticeFilter;
  minLevel: number; // 1-5, inclusive
  maxLevel: number;
  count: number;
  order: "random" | "bank";
  /** An exam code, or ANY_EXAM (42.3). Left out: any exam. */
  exam?: string;
  /** With an exam chosen, also questions not tied to one exam (no exam, or GENERAL). Default on. */
  includeGeneral?: boolean;
};

export type PracticeContext = {
  /** Latest attempt per question for this user: true = right, false = wrong. */
  latestCorrect: Map<string, boolean>;
  ratingStats: Map<string, RatingStats>;
  /** Difficulty level (1-5) shown for each question. */
  level: Map<string, number>;
  /** How often a question should come up in random order (1 normal; lower if downvoted). Default 1. */
  weight?: (id: string) => number;
};

/** Small seeded random number generator (mulberry32), so selections are testable. */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fisher-Yates shuffle (returns a new array). */
export function shuffle<T>(items: T[], random: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * How many questions, from the form (50.1): one of the sizes offered, or "custom" with a
 * typed number from 1 to MAX_SESSION. A bad typed number gets a plain message; anything
 * else odd falls back as normalizeOptions does.
 */
export function parseSessionCount(count: unknown, custom: unknown): { count: number } | { error: string } {
  if (count !== "custom") return { count: Math.min(MAX_SESSION, Math.max(1, Math.round(Number(count) || 10))) };
  const text = String(custom ?? "").trim();
  if (!text) return { error: `Type how many questions you'd like, from 1 to ${MAX_SESSION}.` };
  if (!/^\d+$/.test(text)) return { error: `Type a whole number of questions, from 1 to ${MAX_SESSION}.` };
  const n = Number(text);
  if (n < 1 || n > MAX_SESSION) return { error: `Choose from 1 to ${MAX_SESSION} questions.` };
  return { count: n };
}

/**
 * The chosen criteria in plain words (51.1), for "Only 7 questions meeting your criteria
 * (…) are available": tags, exam, difficulty and which questions. Empty when nothing narrows the bank.
 */
export function describeCriteria(options: PracticeOptions): string[] {
  const criteria: string[] = [];
  if (options.topics.length > 0) {
    const joined =
      options.topics.length === 1
        ? options.topics[0]
        : `${options.topics.slice(0, -1).join(", ")} ${options.match === "all" ? "and" : "or"} ${options.topics.at(-1)}`;
    criteria.push(`tagged ${joined}`);
  }
  if (options.exam && options.exam !== ANY_EXAM) {
    criteria.push(`${options.exam} exam${options.includeGeneral ?? true ? " or general" : " only"}`);
  }
  if (options.minLevel > 1 || options.maxLevel < 5) {
    criteria.push(
      options.minLevel === options.maxLevel
        ? `difficulty ${options.minLevel}`
        : `difficulty ${options.minLevel} to ${options.maxLevel}`,
    );
  }
  if (options.filter === "high-ranking") criteria.push("high-ranking only");
  if (options.filter === "unanswered") criteria.push("ones you haven't answered");
  if (options.filter === "wrong") criteria.push("ones you got wrong last time");
  return criteria;
}

/** "Only 7 questions meeting your criteria (tagged asthma, UKMLA exam or general) are available." (51.1) */
export function shortfallMessage(available: number, criteria: string[]): string {
  const questions = available === 1 ? "1 question" : `${available} questions`;
  const verb = available === 1 ? "is" : "are";
  return criteria.length > 0
    ? `Only ${questions} meeting your criteria (${criteria.join(", ")}) ${verb} available.`
    : `Only ${questions} ${verb} available in the bank.`;
}

/** Checks and normalises options coming from a form. */
export function normalizeOptions(
  input: Partial<Record<keyof PracticeOptions, unknown>>,
  validTopics: string[],
): PracticeOptions {
  const topics = (Array.isArray(input.topics) ? input.topics : []).map(String).filter((t) => validTopics.includes(t));
  const filter = PRACTICE_FILTERS.includes(input.filter as PracticeFilter) ? (input.filter as PracticeFilter) : "any";
  const clampLevel = (v: unknown, fallback: number) => {
    const n = Number(v);
    return Number.isFinite(n) ? Math.min(5, Math.max(1, Math.round(n))) : fallback;
  };
  let minLevel = clampLevel(input.minLevel, 1);
  let maxLevel = clampLevel(input.maxLevel, 5);
  if (minLevel > maxLevel) [minLevel, maxLevel] = [maxLevel, minLevel];
  const count = Math.min(MAX_SESSION, Math.max(1, Math.round(Number(input.count) || 10)));
  const order = input.order === "bank" ? "bank" : "random";
  const match: TagMatch = input.match === "all" ? "all" : "any";
  // A form without the exam choice (an old page) practises every exam, as before 42.3.
  const exam = input.exam === undefined || input.exam === null ? ANY_EXAM : parseExamChoice(input.exam);
  const includeGeneral = input.includeGeneral === "on" || input.includeGeneral === true;
  return { topics: [...new Set(topics)], match, filter, minLevel, maxLevel, count, order, exam, includeGeneral };
}

/** Chooses the questions for a practice session. Returns ids in the order to ask them. */
export function selectQuestions(
  questions: Question[],
  options: PracticeOptions,
  context: PracticeContext,
  random: () => number = Math.random,
): string[] {
  const score = (id: string) => {
    const s = context.ratingStats.get(id);
    return s ? qualityScore(s) : 0;
  };

  const pool = questions.filter((q) => {
    if (!matchesTags(q.tags, options.topics, options.match ?? "any")) return false;
    if (!matchesExam(q.exam, options.exam ?? ANY_EXAM, options.includeGeneral ?? true)) return false;
    const level = context.level.get(q.id) ?? estimateOf(q);
    if (level < options.minLevel - 0.5 || level > options.maxLevel + 0.5) return false;
    switch (options.filter) {
      case "high-ranking":
        return score(q.id) >= HIGH_RANKING_MIN_SCORE;
      case "unanswered":
        return !context.latestCorrect.has(q.id);
      case "wrong":
        return context.latestCorrect.get(q.id) === false;
      default:
        return true;
    }
  });

  // Random: downvoted questions come up less often. Bank order: best-rated first (new ones in the middle).
  const ordered =
    options.order === "random"
      ? weightedShuffle(pool, (q) => context.weight?.(q.id) ?? 1, random)
      : rankQuestions(pool, context.ratingStats);
  return ordered.slice(0, options.count).map((q) => q.id);
}

/**
 * Each question's tags in a compact form for the Practise form (task 23.3): one list of
 * tag names and, per question, the indexes of its tags. Enough to count matches as boxes
 * are ticked, without sending the questions themselves.
 */
export type TagSets = { tags: string[]; sets: number[][] };

export function compactTagSets(questions: { tags: string[] }[]): TagSets {
  const index = new Map<string, number>();
  const tags: string[] = [];
  const sets = questions.map((q) =>
    q.tags.map((t) => {
      let i = index.get(t);
      if (i === undefined) {
        i = tags.length;
        tags.push(t);
        index.set(t, i);
      }
      return i;
    }),
  );
  return { tags, sets };
}

/** How many questions carry the chosen tags (any or all of them), before the other filters. */
export function countMatching(tagSets: TagSets, chosen: string[], match: TagMatch): number {
  if (chosen.length === 0) return tagSets.sets.length;
  return tagSets.sets.filter((set) => matchesTags(set.map((i) => tagSets.tags[i]), chosen, match)).length;
}

/**
 * Live counts beside each tag in "All of these tags" mode (24.12): for every tag, how
 * many questions would match if it were ticked along with the tags already ticked. A
 * ticked tag shows the number matching every ticked tag. Null (use the normal per-tag
 * totals) in "any" mode or with nothing ticked. Tags no matching question carries are 0.
 */
export function liveTagCounts(tagSets: TagSets, chosen: string[], match: TagMatch): Map<string, number> | null {
  if (match !== "all" || chosen.length === 0) return null;
  const chosenIndexes = chosen.map((t) => tagSets.tags.indexOf(t));
  const counts = new Map<string, number>(tagSets.tags.map((t) => [t, 0]));
  for (const t of chosen) counts.set(t, 0);
  // A ticked tag no question carries means nothing matches.
  if (chosenIndexes.includes(-1)) return counts;
  let matching = 0;
  for (const set of tagSets.sets) {
    const has = new Set(set);
    if (!chosenIndexes.every((i) => has.has(i))) continue;
    matching++;
    for (const i of has) counts.set(tagSets.tags[i], (counts.get(tagSets.tags[i]) ?? 0) + 1);
  }
  for (const t of chosen) counts.set(t, matching);
  return counts;
}

/** The Practise address for the current tags and match, so it can be shared (23.3). */
export function practiceUrl(tags: string[], match: TagMatch): string {
  const params = new URLSearchParams();
  for (const t of tags) params.append("tag", t);
  if (match === "all") params.set("match", "all");
  const query = params.toString();
  return query ? `/practice?${query}` : "/practice";
}
