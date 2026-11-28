/** Types for one question, matching schema/question.schema.json (format version 1). */

export type OptionLetter = "A" | "B" | "C" | "D" | "E";

export type QuestionStatus = "draft-needs-clinical-review" | "reviewed";

/** A reference needs a title or a url; publisher and year are optional (task 19.3). */
export type Reference = {
  title?: string;
  publisher?: string;
  year?: number;
  url?: string;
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
  tags: string[];
  location?: string;
  exam?: string;
  difficulty_estimate: number;
  references: Reference[];
  author: string;
  /** Optional single image shown below the stem (task 16.8). */
  image?: { url: string; alt: string };
  original_work: true;
  last_reviewed?: string | null;
};

export const OPTION_LETTERS: OptionLetter[] = ["A", "B", "C", "D", "E"];

/** The options that exist on a question, in letter order. */
export function optionEntries(q: Question): [OptionLetter, string][] {
  return OPTION_LETTERS.flatMap((letter) => {
    const text = q.options[letter];
    return text === undefined ? [] : [[letter, text] as [OptionLetter, string]];
  });
}
