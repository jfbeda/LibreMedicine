/**
 * The thank-you and donation prompt every 100 questions (27.1), and the note asking people
 * to write a question every 20 in between (36.2). Pure, so it's tested
 * without a browser; the localStorage side is in milestone-store.ts.
 *
 * It counts different questions answered, not answers (35.1, the owner's choice):
 * answering a question again doesn't count, and the note only appears on a first answer
 * to a question (see milestoneCount). It shows on the exact milestone only (100, 200, …):
 * if an answer wasn't saved and the count skipped one, that milestone is missed rather
 * than shown late, which is the less annoying failure.
 */
export const MILESTONE_EVERY = 100;
/** The note asking people to write a question of their own (36.2), on the other multiples of 20. */
export const WRITE_PROMPT_EVERY = 20;
export const DONATE_URL = "https://buymeacoffee.com/jack_beda";

/** "add-email" replaces "write" for accounts without an email, every 40 (39.13). */
export type MilestoneKind = "donate" | "write" | "add-email";

/** Any count that brings up a note: every 20 (100, 200, … are the thank-you instead). */
export function isMilestone(count: number): boolean {
  return Number.isInteger(count) && count > 0 && count % WRITE_PROMPT_EVERY === 0;
}

/** Which note a milestone brings up: the thank-you wins when both fall on the same count. */
export function milestoneKind(count: number): MilestoneKind {
  return count % MILESTONE_EVERY === 0 ? "donate" : "write";
}

/** Milestones already shown on this device, from the stored text (bad data: none). */
export function parseShownMilestones(raw: string | null): number[] {
  if (!raw) return [];
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return [];
    return value.filter((n): n is number => isMilestone(n));
  } catch {
    return [];
  }
}

/**
 * The count to check for a milestone after an answer: the number of different questions
 * answered, but only when this answer was the person's first to this question (so going
 * back over old questions never brings the note up). Undefined means "don't check".
 */
export function milestoneCount(questionsAnswered: number | undefined, triesAtThisQuestion: number | undefined) {
  return triesAtThisQuestion === 1 ? questionsAnswered : undefined;
}

export function shouldShowMilestone(count: number | undefined, shown: number[]): boolean {
  return count !== undefined && isMilestone(count) && !shown.includes(count);
}

/** The list to store after showing `count` (sorted, no repeats, the latest 50 kept). */
export function withShownMilestone(shown: number[], count: number): number[] {
  return [...new Set([...shown, count])].sort((a, b) => a - b).slice(-50);
}

export function milestoneHeading(count: number): string {
  return `You've done ${count.toLocaleString("en-GB")} questions so far!`;
}

export const WRITE_PROMPT_MESSAGE =
  "Every question here was written by someone using the site, just like you. If there's a topic you know well, or one " +
  "you wish had more questions, why not write one? Others will get to practise with it, and anyone can improve it later.";

/**
 * The thank-you's first line (39.1, the owner's wording): different questions and every
 * answer, repeats included. Null when the total couldn't be counted.
 */
export function milestoneTotalLine(count: number, totalAnswers: number | undefined): string | null {
  if (totalAnswers === undefined || totalAnswers < count) return null;
  return (
    `You've now tried ${count.toLocaleString("en-GB")} different questions ` +
    `(${totalAnswers.toLocaleString("en-GB")} answers in total, counting repeats).`
  );
}

/** The thank-you's text, naming the running total (the owner's choice): "the last 200 questions" at 200. */
export function milestoneMessage(count: number): string {
  return (
    "Thanks for using LibreMedicine. LibreMedicine is free to use, but it's not free to run: if you think " +
    `you've gotten at least £1 of value out of the last ${count.toLocaleString("en-GB")} questions you have done, ` +
    "please consider a small donation to keep the project going, especially for those for whom paying for " +
    "question banks is simply not an option. All of the donations received go to keeping the website and " +
    "the project running."
  );
}
