export const REPORT_REASONS = [
  { value: "answer_wrong", label: "The answer is wrong" },
  { value: "explanation_wrong", label: "The explanation is wrong or out of date" },
  { value: "unclear", label: "The question is unclear or has more than one right answer" },
  { value: "reference_problem", label: "A reference is wrong or missing" },
  { value: "other", label: "Something else" },
] as const;

export type ReportReason = (typeof REPORT_REASONS)[number]["value"];

export const DETAILS_MIN = 10;
export const DETAILS_MAX = 4000;
export const SOURCE_MAX = 1000;

export type ReportInput = { reason: string; details: string; source: string };

/** Checks a report. Returns the cleaned report, or a list of problems. */
export function parseReport(
  input: ReportInput,
):
  | { ok: true; report: { reason: ReportReason; details: string; source: string | null } }
  | { ok: false; problems: string[] } {
  const problems: string[] = [];
  const reason = REPORT_REASONS.find((r) => r.value === input.reason)?.value;
  if (!reason) problems.push("Choose what's wrong.");
  const details = input.details.trim();
  if (details.length < DETAILS_MIN) problems.push("Describe the problem in a sentence or two.");
  if (details.length > DETAILS_MAX) problems.push(`Keep the description under ${DETAILS_MAX} characters.`);
  const source = input.source.trim();
  if (source.length > SOURCE_MAX) problems.push(`Keep the source under ${SOURCE_MAX} characters.`);
  if (problems.length || !reason) return { ok: false, problems };
  return { ok: true, report: { reason, details, source: source || null } };
}
