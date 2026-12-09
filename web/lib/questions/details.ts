/**
 * Choices for a question's optional location and exam (33.12). The dropdowns offer
 * the standard ones plus every value already used in the bank, so a new location
 * or exam that a writer adds appears for everyone once their question is saved.
 */

export const DEFAULT_LOCATIONS = ["UK"];
export const DEFAULT_EXAMS = ["UKMLA"];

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
