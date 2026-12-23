/** Types for one question, matching schema/question.schema.json (format version 1). */

import type { LegacyQuestionImage, QuestionImage } from "@/lib/images/credit";

export type OptionLetter = "A" | "B" | "C" | "D" | "E";

export type QuestionStatus = "draft-needs-clinical-review" | "reviewed";

/**
 * A reference needs a title or a url; publisher and year are optional (task 19.3).
 * `quote` is the exact sentence from the source that supports the claim (41.5), optional.
 */
export type Reference = {
  title?: string;
  publisher?: string;
  year?: number;
  url?: string;
  quote?: string;
};

export type Question = {
  id: string;
  format_version: 1;
  /** Optional, kept for older files. The bank no longer has a review step. */
  status?: QuestionStatus;
  stem: string;
  options: Partial<Record<OptionLetter, string>>;
  answer: OptionLetter;
  explanation: string;
  /**
   * Optional (task 26.5): why each option is right or wrong, keyed like `options`,
   * shown under that option after answering. Older questions don't have it.
   */
  option_explanations?: Partial<Record<OptionLetter, string>>;
  tags: string[];
  location?: string;
  exam?: string;
  /**
   * Optional since task 24.3: the writer's guess (1 to 5). Difficulty is measured from
   * answers; a question without one starts at DEFAULT_DIFFICULTY (see estimateOf).
   */
  difficulty_estimate?: number;
  references: Reference[];
  author: string;
  /**
   * Optional single image shown below the stem (task 16.8), with its credit and
   * licence (21.3). A site question saved before credits existed loads with a
   * LegacyQuestionImage instead, so the page still works (see merge.ts).
   */
  image?: QuestionImage | LegacyQuestionImage;
  original_work: true;
  last_reviewed?: string | null;
};

export const OPTION_LETTERS: OptionLetter[] = ["A", "B", "C", "D", "E"];

/** Where a question without a difficulty estimate starts: 3, medium (task 24.3). */
export const DEFAULT_DIFFICULTY = 3;

/** The question's starting difficulty: the writer's estimate if it has one, otherwise medium. */
export function estimateOf(q: Pick<Question, "difficulty_estimate">): number {
  return q.difficulty_estimate ?? DEFAULT_DIFFICULTY;
}

/** The options that exist on a question, in letter order. */
export function optionEntries(q: Question): [OptionLetter, string][] {
  return OPTION_LETTERS.flatMap((letter) => {
    const text = q.options[letter];
    return text === undefined ? [] : [[letter, text] as [OptionLetter, string]];
  });
}
