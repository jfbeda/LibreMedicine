import type { OptionLetter } from "./types";

/**
 * Keyboard shortcuts on the question page (25.4): A to E pick an answer, Enter or
 * Space submits it, and once the answer is shown Enter or Space goes to the next
 * question. Kept as a pure function so the rules can be tested.
 */

export type ShortcutAction = { type: "select"; letter: OptionLetter } | { type: "submit" } | { type: "next" };

/** What the key press landed on. */
export type KeyTarget = {
  tag: string;
  /** For an <input>: its type. */
  type?: string;
  /** For an <input>: its name ("answer" for the answer options). */
  name?: string;
  isContentEditable?: boolean;
};

export type KeyInput = {
  key: string;
  ctrlKey?: boolean;
  metaKey?: boolean;
  altKey?: boolean;
  target: KeyTarget;
};

export type PlayerState = {
  /** The answer has been shown. */
  revealed: boolean;
  /** The letters of the options on screen. */
  letters: OptionLetter[];
  selected: OptionLetter | null;
  /** The answer is being checked. */
  pending: boolean;
};

const TEXT_INPUT_TYPES = new Set(["text", "search", "email", "url", "tel", "password", "number", "date", ""]);

/** True while the person is typing, or on a control that handles Enter and Space itself. */
function ignoredTarget(t: KeyTarget): boolean {
  const tag = t.tag.toLowerCase();
  if (t.isContentEditable) return true;
  if (tag === "textarea" || tag === "select") return true;
  if (tag === "button" || tag === "a" || tag === "summary") return true; // Enter and Space already press these
  if (tag === "input") {
    const type = (t.type ?? "").toLowerCase();
    if (TEXT_INPUT_TYPES.has(type)) return true;
    // The answer options are ours; other boxes (star ratings, report reasons) work as usual.
    if ((type === "radio" || type === "checkbox") && t.name !== "answer") return true;
    if (type !== "radio" && type !== "checkbox") return true; // submit buttons, files and the like
  }
  return false;
}

export function shortcutFor(input: KeyInput, state: PlayerState): ShortcutAction | null {
  if (input.ctrlKey || input.metaKey || input.altKey) return null;
  if (ignoredTarget(input.target)) return null;
  const isConfirm = input.key === "Enter" || input.key === " " || input.key === "Spacebar";

  if (state.revealed) return isConfirm ? { type: "next" } : null;
  if (state.pending) return null;

  if (isConfirm) return state.selected ? { type: "submit" } : null;
  if (input.key.length === 1) {
    const letter = input.key.toUpperCase() as OptionLetter;
    if (state.letters.includes(letter)) return { type: "select", letter };
  }
  return null;
}

/** "A–E" (or "A–D") for the hint, from the letters on screen. */
export function letterRange(letters: OptionLetter[]): string {
  if (letters.length === 0) return "";
  return letters.length === 1 ? letters[0] : `${letters[0]}–${letters[letters.length - 1]}`;
}
