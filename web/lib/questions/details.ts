/**
 * Choices for a question's optional location and exam (33.12). The dropdowns offer
 * the standard ones plus every value already used in the bank, so a new location
 * or exam that a writer adds appears for everyone once their question is saved.
 */

export const DEFAULT_LOCATIONS = ["UK"];
/**
 * "GENERAL" marks a question not tied to one exam (42.3); a question with no exam counts
 * as general too. Offered to writers after the UKMLA.
 */
export const GENERAL_EXAM = "GENERAL";
export const DEFAULT_EXAMS = ["UKMLA", GENERAL_EXAM];

/** The exam the Practise page starts on, unless the person saved another on the Account page (42.3). */
export const DEFAULT_PRACTICE_EXAM = "UKMLA";
/** "Any exam" on the Practise page: no exam filter. */
export const ANY_EXAM = "any";

/** True for a question not tied to one exam: no exam given, or GENERAL. */
export function isGeneralQuestion(exam: string | undefined): boolean {
  return !exam || exam === GENERAL_EXAM;
}

/**
 * Whether a question belongs in a session for `chosen` (an exam, or ANY_EXAM), adding
 * general questions when `includeGeneral` is on (42.3).
 */
export function matchesExam(exam: string | undefined, chosen: string, includeGeneral: boolean): boolean {
  if (chosen === ANY_EXAM) return true;
  if (exam === chosen) return true;
  return includeGeneral && isGeneralQuestion(exam);
}

/** The exams to offer on the Practise page: every exam in the bank except GENERAL, which the tick box covers. */
export function practiceExams(choices: DetailChoices): string[] {
  return choices.exams.filter((e) => e !== GENERAL_EXAM);
}

/** A saved or submitted exam choice made safe: a real exam code, ANY_EXAM, or the default. */
export function parseExamChoice(value: unknown): string {
  const v = typeof value === "string" ? value.trim() : "";
  if (v === ANY_EXAM) return ANY_EXAM;
  return v && v !== GENERAL_EXAM && /^[A-Z0-9-]{1,40}$/.test(v) ? v : DEFAULT_PRACTICE_EXAM;
}

/** The same rules as the validator (schema/question.schema.json). */
export const LOCATION_PATTERN = /^[A-Z]{2,5}$/;
export const EXAM_PATTERN = /^[A-Z0-9-]+$/;

export type DetailChoices = { locations: string[]; exams: string[] };

/** Standard choices first, then the others in the bank, A to Z, each once. */
function merge(defaults: string[], used: (string | undefined)[], pattern: RegExp): string[] {
  const extra = [...new Set(used.filter((v): v is string => Boolean(v) && pattern.test(v!)))]
    .filter((v) => !defaults.includes(v))
    .sort((a, b) => a.localeCompare(b));
  return [...defaults, ...extra];
}

export function detailChoices(questions: { location?: string; exam?: string }[]): DetailChoices {
  return {
    locations: merge(
      DEFAULT_LOCATIONS,
      questions.map((q) => q.location),
      LOCATION_PATTERN,
    ),
    exams: merge(
      DEFAULT_EXAMS,
      questions.map((q) => q.exam),
      EXAM_PATTERN,
    ),
  };
}

/** What someone types as a new location, tidied: capitals only ("uk " → "UK"). */
export function tidyLocation(input: string): string {
  return input.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 5);
}

/** What someone types as a new exam, tidied: capitals, digits and hyphens ("usmle step 1" → "USMLE-STEP-1"). */
export function tidyExam(input: string): string {
  return input
    .toUpperCase()
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^A-Z0-9-]/g, "")
    .slice(0, 30);
}
