import type { OptionLetter } from "./types";

/**
 * How others answered a question (task 18.3). Answers are counted by option
 * TEXT (attempts.chosen_text), so they stay with the right option when options
 * are re-lettered. An option whose text changed starts from zero.
 */

/** Below this many counted answers, percentages would mislead, so none are shown. */
export const MIN_RESPONSES = 5;

export type AnswerDistribution = {
  /** People whose first answer matches one of the current options. */
  total: number;
  /** Percentage per option, whole numbers adding up to 100. Empty below MIN_RESPONSES. */
  percents: Partial<Record<OptionLetter, number>>;
};

/** Whole-number percentages that add up to exactly 100 (largest remainder method). */
export function wholePercents(counts: number[]): number[] {
  const total = counts.reduce((a, b) => a + b, 0);
  if (total === 0) return counts.map(() => 0);
  const exact = counts.map((c) => (c * 100) / total);
  const floors = exact.map(Math.floor);
  let left = 100 - floors.reduce((a, b) => a + b, 0);
  const order = exact.map((e, i) => ({ i, rem: e - Math.floor(e) })).sort((a, b) => b.rem - a.rem || a.i - b.i);
  for (const { i } of order) {
    if (left <= 0) break;
    floors[i] += 1;
    left -= 1;
  }
  return floors;
}

/** Matches per-text counts to the current options and works out percentages. */
export function answerDistribution(
  options: [OptionLetter, string][],
  counts: { chosen_text: string; people: number }[],
): AnswerDistribution {
  const byText = new Map<string, number>();
  for (const c of counts) {
    const key = c.chosen_text.trim();
    byText.set(key, (byText.get(key) ?? 0) + c.people);
  }
  const perOption = options.map(([, text]) => byText.get(text.trim()) ?? 0);
  const total = perOption.reduce((a, b) => a + b, 0);
  if (total < MIN_RESPONSES) return { total, percents: {} };
  const pct = wholePercents(perOption);
  return { total, percents: Object.fromEntries(options.map(([letter], i) => [letter, pct[i]])) };
}
