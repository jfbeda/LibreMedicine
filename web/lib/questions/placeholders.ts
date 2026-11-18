import { OPTION_LETTERS, type OptionLetter } from "./types";

/**
 * Placeholders let an explanation refer to options without hard-coding a letter
 * (task 18.2). Options are re-lettered into alphabetical order when a question is
 * saved, so "Answer B is wrong" could end up pointing at the wrong option.
 *
 *   \correct            the correct answer's letter
 *   \answerA … \answerE  the option with that letter in the question file
 *                        (the letter it has on the "Write a question" form)
 *
 * When options are re-lettered, `remapPlaceholders` updates every \answerX, so a
 * placeholder always follows its option's text. On screen, each one becomes a letter.
 */

/** A valid placeholder. The letter must not be followed by another letter or digit. */
const PLACEHOLDER = /\\(?:correct|answer([A-E]))(?![A-Za-z0-9])/g;

/** Anything that looks like a placeholder, valid or not (used to report typos). */
const LOOKS_LIKE_PLACEHOLDER = /\\(?:correct|answer)[A-Za-z0-9]*/gi;

/**
 * Replaces placeholders with letters. `mapping` turns a file letter into the letter
 * shown on screen; leave it out when the options are already in display order
 * (as they are in saved questions).
 */
export function fillPlaceholders(
  text: string,
  answer: OptionLetter | "",
  mapping?: Partial<Record<OptionLetter, OptionLetter>>,
): string {
  return text.replace(PLACEHOLDER, (token, letter: OptionLetter | undefined) => {
    const fileLetter = letter ?? answer;
    if (!fileLetter) return token;
    return mapping?.[fileLetter] ?? fileLetter;
  });
}

/** Rewrites \answerX placeholders after options are re-lettered (old letter -> new letter). */
export function remapPlaceholders(text: string, mapping: Partial<Record<OptionLetter, OptionLetter>>): string {
  return text.replace(PLACEHOLDER, (token, letter: OptionLetter | undefined) =>
    letter ? `\\answer${mapping[letter] ?? letter}` : token,
  );
}

/** Problems with the placeholders in `text`, given the option letters that exist. */
export function placeholderProblems(text: string, letters: OptionLetter[]): string[] {
  const problems = new Set<string>();
  for (const [token] of text.matchAll(LOOKS_LIKE_PLACEHOLDER)) {
    const valid = /^\\(?:correct|answer[A-E])$/.test(token);
    if (!valid) {
      problems.add(
        `The explanation has “${token}”, which isn't a placeholder. Use \\correct or \\answerA to \\answerE.`,
      );
      continue;
    }
    const letter = token.slice("\\answer".length) as OptionLetter;
    if (token !== "\\correct" && !letters.includes(letter)) {
      problems.add(`The explanation refers to ${token}, but there is no option ${letter}.`);
    }
  }
  return [...problems];
}

/** A starting explanation: one line for the correct answer, one for each other option. */
export function explanationTemplate(letters: OptionLetter[], answer: OptionLetter | ""): string {
  const lines = [`Answer \\correct is correct because ______`];
  for (const l of OPTION_LETTERS) {
    if (letters.includes(l) && l !== answer) lines.push(`Answer \\answer${l} is wrong because ______`);
  }
  return lines.join("\n\n");
}

/** True if `text` is a template made by `explanationTemplate` and not yet filled in. */
export function isUntouchedTemplate(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return true;
  return trimmed
    .split(/\n\s*\n/)
    .every((line) => /^Answer \\(?:correct is correct|answer[A-E] is wrong) because ______$/.test(line.trim()));
}
