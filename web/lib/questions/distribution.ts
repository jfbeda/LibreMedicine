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

/** Totals per option text, with the question version that was live when people answered. */
export type VersionedCount = { chosen_text: string; version: number; people: number };

/** The options a minor edit reworded (task 19.1), as old text -> new text. */
export type VersionRenames = { version: number; renames: { from: string; to: string }[] };

/** Reads a stored option_renames value (JSON), keeping only well-formed { from, to } pairs. */
export function parseRenames(value: unknown): VersionRenames["renames"] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((r) =>
    r && typeof r === "object" && typeof r.from === "string" && typeof r.to === "string"
      ? [{ from: r.from, to: r.to }]
      : [],
  );
}

/**
 * Carries answers through minor edits (task 19.1). An answer given at version v
 * follows the renames of every later minor edit, in order (each edit's renames
 * apply together, so swaps work). It then counts towards the latest of those
 * texts that is still an option; if none is, its original text is kept, so it
 * matches by text as before (for example after an admin revert). Normal edits
 * record no renames, so a reworded option starts again from zero.
 */
export function followRenames(
  counts: VersionedCount[],
  minorEdits: VersionRenames[],
  currentTexts: string[],
): { chosen_text: string; people: number }[] {
  const current = new Set(currentTexts.map((t) => t.trim()));
  const edits = [...minorEdits].sort((a, b) => a.version - b.version);
  return counts.map(({ chosen_text, version, people }) => {
    const original = chosen_text.trim();
    let text = original;
    let best = current.has(original) ? original : null;
    for (const edit of edits) {
      if (edit.version <= version) continue;
      const rename = edit.renames.find((r) => r.from.trim() === text);
      if (!rename) continue;
      text = rename.to.trim();
      if (current.has(text)) best = text;
    }
    return { chosen_text: best ?? original, people };
  });
}

/**
 * The renames to record when restoring an earlier version (task 22.2), so answers
 * given since a minor edit follow the options back to their restored wording.
 *
 * Each option of the restored version (R) is followed through the minor edits saved
 * after it, up to the current version, giving the wording it has now. Where that
 * differs and is still a current option, the restore records "now -> restored".
 * Normal edits record no renames, so an option a normal edit reworded isn't
 * followed (its answers started again from zero, as before). Nothing is recorded
 * if the two versions have a different number of options, as for minor edits.
 */
export function restoreRenames(
  restored: { version: number; options: string[] },
  currentOptions: string[],
  minorEdits: VersionRenames[],
): VersionRenames["renames"] {
  if (restored.options.length !== currentOptions.length) return [];
  const current = new Set(currentOptions.map((t) => t.trim()));
  const edits = [...minorEdits].filter((e) => e.version > restored.version).sort((a, b) => a.version - b.version);
  const renames: VersionRenames["renames"] = [];
  for (const option of restored.options) {
    const original = option.trim();
    let text = original;
    for (const edit of edits) {
      const rename = edit.renames.find((r) => r.from.trim() === text);
      if (rename) text = rename.to.trim();
    }
    if (text !== original && current.has(text) && !renames.some((r) => r.from === text)) {
      renames.push({ from: text, to: original });
    }
  }
  return renames.slice(0, 5);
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
