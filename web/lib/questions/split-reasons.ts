import { OPTION_LETTERS, type OptionLetter } from "./types";

/**
 * Moving an older explanation's per-option lines into the per-option boxes (26.10).
 * Works on editor text: option letters there are the box letters (box 1 = A), and
 * placeholders use box numbers (\answer1…). A paragraph is about one option when it
 * starts with:
 *   "C: …"                       the older letter-and-colon style (the "C:" is dropped)
 *   "\answer3 is wrong because…" a placeholder, optionally after "Answer " (kept whole)
 *   "\correct is correct…"       the correct answer (kept whole)
 *   "Answer C is wrong…"         a bare letter after "Answer " (kept whole)
 * As on screen (Paragraphs), a line starting "C:" or "Answer C" starts a new paragraph
 * even without a blank line. Everything else stays in the general explanation.
 */

export type SplitResult = {
  explanation: string;
  reasons: Partial<Record<OptionLetter, string>>;
  /** The options that received text, in letter order. */
  moved: OptionLetter[];
};

function paragraphsOf(text: string): string[] {
  return text
    .replace(/\r\n/g, "\n")
    .replace(/\n(\s*(?:[A-E]:|Answer [A-E]\b))/g, "\n\n$1")
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

/** Which option a paragraph is about, and the text to keep; null if it's general. */
function optionOf(paragraph: string, answer: OptionLetter | ""): { letter: OptionLetter; text: string } | null {
  const colon = /^([A-E]):\s*/.exec(paragraph);
  if (colon) return { letter: colon[1] as OptionLetter, text: paragraph.slice(colon[0].length).trim() };
  const box = /^(?:Answer\s+)?\\answer([1-5])(?![A-Za-z0-9])/.exec(paragraph);
  if (box) return { letter: OPTION_LETTERS[Number(box[1]) - 1], text: paragraph };
  if (answer && /^(?:Answer\s+)?\\correct(?![A-Za-z0-9])/.test(paragraph)) return { letter: answer, text: paragraph };
  const bare = /^Answer ([A-E])\b/.exec(paragraph);
  if (bare) return { letter: bare[1] as OptionLetter, text: paragraph };
  return null;
}

/**
 * Splits the per-option paragraphs out of `explanation`. `filled` are the option boxes
 * that have text (as letters); paragraphs about any other option stay where they are.
 * Moved text is added after anything already in that option's box. Null when there's
 * nothing to move, so the editor can hide the button.
 */
export function splitOptionLines(
  explanation: string,
  existing: Partial<Record<OptionLetter, string>>,
  filled: OptionLetter[],
  answer: OptionLetter | "",
): SplitResult | null {
  const keep: string[] = [];
  const moved = new Map<OptionLetter, string[]>();
  for (const paragraph of paragraphsOf(explanation)) {
    const option = optionOf(paragraph, answer);
    if (option && option.text && filled.includes(option.letter)) {
      moved.set(option.letter, [...(moved.get(option.letter) ?? []), option.text]);
    } else {
      keep.push(paragraph);
    }
  }
  if (moved.size === 0) return null;

  const reasons: Partial<Record<OptionLetter, string>> = { ...existing };
  for (const [letter, texts] of moved) {
    const before = (existing[letter] ?? "").trim();
    reasons[letter] = [before, ...texts].filter(Boolean).join("\n\n");
  }
  return {
    explanation: keep.join("\n\n"),
    reasons,
    moved: OPTION_LETTERS.filter((l) => moved.has(l)),
  };
}
