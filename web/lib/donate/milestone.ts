/**
 * The thank-you and donation prompt every 100 answers (27.1). Pure, so it's tested
 * without a browser; the localStorage side is in milestone-store.ts.
 *
 * It counts every saved answer (attempt rows), not distinct questions, because answering
 * the same question again is still practice. It shows on the exact milestone only (100,
 * 200, …): if an answer wasn't saved and the count skipped one, that milestone is missed
 * rather than shown late, which is the less annoying failure.
 */
export const MILESTONE_EVERY = 100;
export const DONATE_URL = "https://buymeacoffee.com/jack_beda";

export function isMilestone(count: number): boolean {
  return Number.isInteger(count) && count > 0 && count % MILESTONE_EVERY === 0;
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

export const MILESTONE_MESSAGE =
  "Thanks for using LibreMedicine. It's free, has no adverts and is run by volunteers. " +
  "If it's helping you, please consider a small donation to keep it going: even £1 makes a difference.";
