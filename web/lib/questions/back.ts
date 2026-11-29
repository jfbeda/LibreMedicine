/**
 * Which way back a question page offers (task 24.7), from what's in its address:
 *  - in a practice session (?session=…): the session's own links;
 *  - opened from My questions (?from=my-questions): "← Back to my questions";
 *  - opened from a tag's list (?topic=asthma, one of the question's tags): "← Back to Asthma";
 *  - otherwise nothing, rather than naming a tag that could give the answer away (23.2).
 * Only known `from` values are accepted; anything else is ignored.
 */

export const FROM_MY_QUESTIONS = "my-questions";
const KNOWN_FROM = new Set([FROM_MY_QUESTIONS]);

export type BackChoice =
  | { kind: "session" }
  | { kind: "my-questions"; href: "/my-questions"; label: "my questions" }
  | { kind: "topic"; tag: string }
  | { kind: "none" };

export function chooseBack(input: {
  inSession: boolean;
  from: string | null;
  topic: string | null;
  /** The question's tags that can be followed. */
  tags: string[];
}): BackChoice {
  if (input.inSession) return { kind: "session" };
  if (input.from && KNOWN_FROM.has(input.from)) return { kind: "my-questions", href: "/my-questions", label: "my questions" };
  if (input.topic && input.tags.includes(input.topic)) return { kind: "topic", tag: input.topic };
  return { kind: "none" };
}

/** The address of a question opened from My questions. */
export function questionHrefFromMyQuestions(id: string): string {
  return `/questions/${encodeURIComponent(id)}?from=${FROM_MY_QUESTIONS}`;
}
