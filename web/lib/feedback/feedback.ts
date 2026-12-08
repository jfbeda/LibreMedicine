/**
 * Feedback from the footer's Feedback page (26.7). The same rules as submit_feedback()
 * in migration 0023, checked on the server before calling it, so people get plain
 * messages. Pure, so it's unit tested.
 */

export const FEEDBACK_KINDS = [
  { value: "feature", label: "A feature request or idea" },
  { value: "problem", label: "Something's wrong" },
  { value: "other", label: "Something else" },
] as const;

export type FeedbackKind = (typeof FEEDBACK_KINDS)[number]["value"];

export const MAX_FEEDBACK_LENGTH = 2000;

export type Feedback = { kind: FeedbackKind; message: string; replyEmail: string | null };

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/**
 * The admin header link (26.12): "Feedback (3)" while 3 aren't done, with the accessible
 * name "Feedback, 3 not done"; just "Feedback" when none are waiting or the count is unknown.
 */
export function feedbackLinkLabel(notDone: number | null): { label: string; ariaLabel?: string } {
  if (!notDone || notDone < 1) return { label: "Feedback" };
  return { label: `Feedback (${notDone})`, ariaLabel: `Feedback, ${notDone} not done` };
}

export function feedbackKindLabel(kind: string): string {
  return FEEDBACK_KINDS.find((k) => k.value === kind)?.label ?? kind;
}

/**
 * Checks what the form sent. A reply address is only kept for logged-out senders:
 * signed-in people are linked by their account instead.
 */
export function parseFeedback(
  raw: { kind: unknown; message: unknown; replyEmail?: unknown },
  signedIn: boolean,
): { ok: true; feedback: Feedback } | { ok: false; errors: string[] } {
  const errors: string[] = [];
  const kind = FEEDBACK_KINDS.find((k) => k.value === raw.kind)?.value;
  if (!kind) errors.push("Choose what kind of feedback this is.");

  const message = typeof raw.message === "string" ? raw.message.trim() : "";
  if (!message) errors.push("Write your feedback.");
  else if (message.length > MAX_FEEDBACK_LENGTH)
    errors.push(`Keep your feedback under ${MAX_FEEDBACK_LENGTH} characters (it's ${message.length}).`);

  const email = !signedIn && typeof raw.replyEmail === "string" ? raw.replyEmail.trim() : "";
  if (email && (email.length > 254 || !EMAIL.test(email)))
    errors.push("That reply address doesn't look like an email address. Leave it empty if you'd rather not say.");

  if (errors.length || !kind) return { ok: false, errors };
  return { ok: true, feedback: { kind, message, replyEmail: email || null } };
}
