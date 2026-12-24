import type { OptionLetter } from "./types";

/**
 * Opening a question already answered (54.1): /questions/<id>?review=B shows it as if B had
 * just been chosen (the exam results link here), without saving anything. The answer key
 * already reaches the browser while a question is read (33.8), so this shows nothing that
 * wasn't there before.
 */
export function reviewHref(questionId: string, chosen: OptionLetter): string {
  return `/questions/${questionId}?review=${chosen}`;
}

/** The letter in ?review=, if it's one of the question's options; otherwise null. */
export function parseReviewLetter(value: string | null, letters: OptionLetter[]): OptionLetter | null {
  return value && (letters as string[]).includes(value) ? (value as OptionLetter) : null;
}
