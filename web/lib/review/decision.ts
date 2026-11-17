export const DECISIONS = ["accept", "changes_requested", "reject"] as const;
export type Decision = (typeof DECISIONS)[number];

/** Checks a reviewer's decision on a submission. Changes and rejections need a comment. */
export function parseDecision(input: {
  decision: unknown;
  comment: unknown;
  clinicallyChecked?: unknown;
}):
  { ok: true; decision: Decision; comment: string | null; clinicallyChecked: boolean } | { ok: false; error: string } {
  const decision = DECISIONS.find((d) => d === input.decision);
  if (!decision) return { ok: false, error: "Choose accept, request changes or reject." };
  const comment = typeof input.comment === "string" ? input.comment.trim() : "";
  if (comment.length > 4000) return { ok: false, error: "Keep the comment under 4,000 characters." };
  if (decision !== "accept" && comment.length < 5) {
    return { ok: false, error: "Tell the author what to change, or why it isn't accepted." };
  }
  return {
    ok: true,
    decision,
    comment: comment || null,
    clinicallyChecked: decision === "accept" && input.clinicallyChecked === true,
  };
}

/** Today's date in the UK as YYYY-MM-DD (for last_reviewed). */
export function todayInLondon(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London" }).format(now);
}
