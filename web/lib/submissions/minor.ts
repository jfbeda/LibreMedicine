import { OPTION_LETTERS, type OptionLetter } from "@/lib/questions/types";
import type { SubmissionInput } from "./build";

/**
 * Minor edits (task 19.1): typo, wording and formatting fixes. They don't need a
 * summary, are marked in the history, and keep the "how others answered" counts:
 * each reworded option is recorded as old text -> new text so earlier answers
 * follow it.
 *
 * Options are matched by their box on the edit form (numbered 1 to 5 on screen,
 * keyed A to E inside the form). The form is filled from the saved question with
 * the same letters (questionToInput), so box 2 before the edit is option B of
 * the saved question.
 */

/** One reworded option: the text before and after a minor edit. */
export type OptionRename = { from: string; to: string };

/** The parts of the saved question a minor edit is compared with. */
export type MinorEditBase = { options: Partial<Record<OptionLetter, string>>; answer: string };

const text = (s: string | undefined) => (s ?? "").trim();
const filledLetters = (options: Partial<Record<OptionLetter, string>>) =>
  OPTION_LETTERS.filter((l) => text(options[l]) !== "");

/** Why this edit can't be saved as minor; empty means it can. */
export function minorEditProblems(base: MinorEditBase, input: Pick<SubmissionInput, "options" | "answer">): string[] {
  const problems: string[] = [];
  if (filledLetters(base.options).join() !== filledLetters(input.options).join())
    problems.push("A minor edit can't add or remove options. Untick “Minor edit” and say what you changed.");
  if (base.answer !== input.answer)
    problems.push("A minor edit can't change the correct answer. Untick “Minor edit” and say what you changed.");
  return problems;
}

/** The options whose text changed, as old text -> new text, matched by form box. */
export function optionRenames(base: MinorEditBase, input: Pick<SubmissionInput, "options">): OptionRename[] {
  return OPTION_LETTERS.flatMap((l) => {
    const from = text(base.options[l]);
    const to = text(input.options[l]);
    return from && to && from !== to ? [{ from, to }] : [];
  });
}
