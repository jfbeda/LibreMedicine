import { remapPlaceholders } from "./placeholders";
import { OPTION_LETTERS, type OptionLetter, type Question } from "./types";

/**
 * Options are shown in alphabetical order (task 16.6). "Alphabetical" here is a
 * natural sort that ignores case and compares numbers as numbers ("2 mg" before
 * "10 mg"). scripts/validate_questions.py uses the same rule.
 */

/** Sort key: lower-cased text split into text and number chunks. */
export function naturalKey(text: string): (string | number)[] {
  return text
    .trim()
    .toLowerCase()
    .split(/(\d+(?:\.\d+)?)/)
    .filter((part) => part !== "")
    .map((part) => (/^\d+(?:\.\d+)?$/.test(part) ? Number(part) : part));
}

export function compareNatural(a: string, b: string): number {
  const ka = naturalKey(a);
  const kb = naturalKey(b);
  for (let i = 0; i < Math.min(ka.length, kb.length); i++) {
    const x = ka[i];
    const y = kb[i];
    if (x === y) continue;
    if (typeof x === "number" && typeof y === "number") return x - y;
    if (typeof x === "number") return -1; // numbers before text
    if (typeof y === "number") return 1;
    return x < y ? -1 : 1;
  }
  return ka.length - kb.length;
}

/** True if the options are already in alphabetical order. */
export function optionsAreSorted(options: Partial<Record<OptionLetter, string>>): boolean {
  const texts = OPTION_LETTERS.map((l) => options[l]).filter((t): t is string => t !== undefined);
  return texts.every((t, i) => i === 0 || compareNatural(texts[i - 1], t) <= 0);
}

/**
 * Relabels the option entries in an explanation using `mapping` (old letter ->
 * new letter) and puts them back into letter order. An entry starts at any line
 * beginning "A:" to "E:" and runs until the next entry or a blank line. Text
 * before the first entry stays first; any text after the entries stays last.
 * Entries are separated by blank lines so each shows as its own paragraph.
 * Placeholders such as \answerB are re-lettered too (task 18.2).
 */
export function remapExplanation(original: string, mapping: Record<OptionLetter, OptionLetter>): string {
  const explanation = remapPlaceholders(original, mapping);
  const lines = explanation.replace(/\s+$/, "").split("\n");
  const before: string[] = [];
  const after: string[] = [];
  const entries: { letter: OptionLetter; lines: string[] }[] = [];
  let current: { letter: OptionLetter; lines: string[] } | null = null;

  for (const line of lines) {
    const m = /^(\s*)([A-E]):/.exec(line);
    if (m) {
      const letter = mapping[m[2] as OptionLetter] ?? (m[2] as OptionLetter);
      current = { letter, lines: [line.replace(/^(\s*)[A-E]:/, `$1${letter}:`)] };
      entries.push(current);
    } else if (line.trim() === "") {
      current = null;
      (entries.length ? after : before).push(line);
    } else if (current) {
      current.lines.push(line);
    } else {
      (entries.length ? after : before).push(line);
    }
  }
  if (entries.length === 0) return explanation;

  entries.sort((a, b) => a.letter.localeCompare(b.letter));
  const head = before.join("\n").replace(/\s+$/, "");
  const tail = after.join("\n").trim();
  const body = entries.map((e) => e.lines.join("\n")).join("\n\n");
  return [head, body, tail].filter(Boolean).join("\n\n");
}

/**
 * Re-letters a question so its options are in alphabetical order, keeping the
 * correct answer and the explanation's option paragraphs pointing at the same text.
 */
export function sortOptions(question: Question): { question: Question; mapping: Record<OptionLetter, OptionLetter> } {
  const entries = OPTION_LETTERS.flatMap((l) =>
    question.options[l] === undefined ? [] : [[l, question.options[l] as string] as const],
  );
  const sorted = [...entries].sort((a, b) => compareNatural(a[1], b[1]));
  const mapping = {} as Record<OptionLetter, OptionLetter>;
  const options: Partial<Record<OptionLetter, string>> = {};
  sorted.forEach(([oldLetter, text], i) => {
    mapping[oldLetter] = OPTION_LETTERS[i];
    options[OPTION_LETTERS[i]] = text;
  });
  const unchanged = sorted.every(([oldLetter], i) => oldLetter === OPTION_LETTERS[i]);
  if (unchanged) return { question, mapping };
  return {
    question: {
      ...question,
      options,
      answer: mapping[question.answer],
      explanation: remapExplanation(question.explanation, mapping),
    },
    mapping,
  };
}
