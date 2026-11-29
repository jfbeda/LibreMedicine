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

/*
 * The website editor (task 19.2) labels option boxes 1 to 5, not A to E, so
 * writers type \answer1 to \answer5 there (box numbers). Box N is option letter
 * N in the file (1 = A … 5 = E). The editor's text is converted to letters on
 * save and back to numbers when a question is loaded for editing, so the stored
 * format, the validator and the question files keep using letters.
 */

/** A box-number placeholder as typed in the editor. */
const BOX_PLACEHOLDER = /\\answer([1-5])(?![A-Za-z0-9])/g;

/** Editor text -> file text: \answer1 … \answer5 become \answerA … \answerE. */
export function toFileLetters(text: string): string {
  return text.replace(BOX_PLACEHOLDER, (_, n: string) => `\\answer${OPTION_LETTERS[Number(n) - 1]}`);
}

/** File text -> editor text: \answerA … \answerE become \answer1 … \answer5. */
export function toBoxNumbers(text: string): string {
  return text.replace(PLACEHOLDER, (token, letter: OptionLetter | undefined) =>
    letter ? `\\answer${OPTION_LETTERS.indexOf(letter) + 1}` : token,
  );
}

/** Problems with the placeholders in editor text, given the option boxes that are filled (1 to 5). */
export function editorPlaceholderProblems(text: string, boxes: number[]): string[] {
  const problems = new Set<string>();
  for (const [token] of text.matchAll(LOOKS_LIKE_PLACEHOLDER)) {
    if (!/^\\(?:correct|answer[1-5])$/.test(token)) {
      problems.add(
        `The explanation has “${token}”, which isn't a placeholder. Use \\correct, or \\answer1 to \\answer5 for the option boxes.`,
      );
      continue;
    }
    const box = Number(token.slice("\\answer".length));
    if (token !== "\\correct" && !boxes.includes(box)) {
      problems.add(`The explanation refers to ${token}, but option ${box} is empty.`);
    }
  }
  return [...problems];
}

/**
 * A starting explanation for the editor: one line for the correct answer, one
 * for each other option, using box numbers. `letters` are the filled boxes as
 * letters (box 1 = A).
 */
export function explanationTemplate(letters: OptionLetter[], answer: OptionLetter | ""): string {
  // No "Answer" prefix (24.9): students see, for example, "B is correct because…".
  const lines = [`\\correct is correct because ______`];
  OPTION_LETTERS.forEach((l, i) => {
    if (letters.includes(l) && l !== answer) lines.push(`\\answer${i + 1} is wrong because ______`);
  });
  return lines.join("\n\n");
}

/** The blank the template leaves for the writer's reasoning. */
export const BLANK = "______";

/** True while the explanation still has a blank to fill in (24.6: only then is "Replace each ______" shown). */
export function hasBlanks(text: string): boolean {
  return text.includes(BLANK);
}

/**
 * True if `text` is a template made by `explanationTemplate` and not yet filled in,
 * in today's wording or the older one whose lines start "Answer " (before 24.9), which
 * a half-written draft may still have.
 */
export function isUntouchedTemplate(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return true;
  return trimmed
    .split(/\n\s*\n/)
    .every((line) => /^(?:Answer )?\\(?:correct is correct|answer[1-5] is wrong) because ______$/.test(line.trim()));
}
