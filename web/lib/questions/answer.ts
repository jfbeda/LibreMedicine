import type { DifficultyDisplay } from "@/lib/difficulty/elo";
import type { AnswerDistribution } from "./distribution";
import { fillPlaceholders } from "./placeholders";
import { estimateOf, type OptionLetter, type Question, type Reference } from "./types";

/** What the user sees after answering. */
export type AnswerReveal = {
  correct: boolean;
  chosen: OptionLetter;
  answer: OptionLetter;
  explanation: string;
  /** Why each option is right or wrong (26.5), placeholders filled in; only options that have one. */
  optionExplanations?: Partial<Record<OptionLetter, string>>;
  references: Reference[];
  location?: string;
  exam?: string;
  difficultyEstimate: number;
  /** Filled in by the server when difficulty data is available. */
  difficulty?: DifficultyDisplay;
  /** How others answered (first attempts), when the data is available. */
  distribution?: AnswerDistribution;
};

/** True if `value` is one of this question's option letters. */
export function isOptionOf(question: Question, value: unknown): value is OptionLetter {
  return (
    typeof value === "string" &&
    Object.hasOwn(question.options, value) &&
    question.options[value as OptionLetter] !== undefined
  );
}

/**
 * Everything shown after answering except which option was chosen (33.8). Fetched in the
 * background while the question is read, so "Submit answer" shows the result at once;
 * the server still marks and saves the answer. Acceptable because the bank is open
 * (answers are public in the repository), as for offline practice (32.5).
 */
export type AnswerKey = Omit<AnswerReveal, "correct" | "chosen">;

export function answerKeyOf(question: Question): AnswerKey {
  return {
    answer: question.answer,
    explanation: fillPlaceholders(question.explanation, question.answer),
    ...(question.option_explanations
      ? {
          optionExplanations: Object.fromEntries(
            Object.entries(question.option_explanations).map(([l, text]) => [l, fillPlaceholders(text, question.answer)]),
          ),
        }
      : {}),
    references: question.references,
    location: question.location,
    exam: question.exam,
    difficultyEstimate: estimateOf(question),
  };
}

/** The reveal for a chosen option, from a key fetched earlier (in the browser, 33.8). */
export function revealFromKey(key: AnswerKey, chosen: OptionLetter): AnswerReveal {
  return { ...key, correct: chosen === key.answer, chosen };
}

/** Marks an answer and builds what to reveal. Returns null if `chosen` isn't one of the options. */
export function checkAnswer(question: Question, chosen: unknown): AnswerReveal | null {
  if (!isOptionOf(question, chosen)) return null;
  return revealFromKey(answerKeyOf(question), chosen);
}
