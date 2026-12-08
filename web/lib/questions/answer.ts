import type { DifficultyDisplay } from "@/lib/difficulty/elo";
import type { AnswerDistribution } from "./distribution";
import { fillPlaceholders } from "./placeholders";
import { estimateOf, type OptionLetter, type Question, type Reference } from "./types";

/** What the user sees after answering. Sent to the browser only after they submit. */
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

/** Marks an answer and builds what to reveal. Returns null if `chosen` isn't one of the options. */
export function checkAnswer(question: Question, chosen: unknown): AnswerReveal | null {
  if (!isOptionOf(question, chosen)) return null;
  return {
    correct: chosen === question.answer,
    chosen,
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
