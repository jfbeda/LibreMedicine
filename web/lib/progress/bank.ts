/**
 * "You've answered 12 of 33 questions (36%)" (26.3). Counts distinct questions that are
 * in the bank now (listed: not hidden, out of rotation or deleted) and that the person
 * has answered at least once. A question answered and later hidden drops out of both
 * numbers, so the count never passes the total; it comes back if the question does.
 */
export type BankProgress = { answered: number; total: number; percent: number };

export function bankProgress(answered: Set<string>, listedIds: string[]): BankProgress {
  const ids = new Set(listedIds);
  let count = 0;
  for (const id of ids) if (answered.has(id)) count++;
  return { answered: count, total: ids.size, percent: roundPercent(count, ids.size) };
}

/** Rounded, but never 0% once something is done, nor 100% until everything is. */
function roundPercent(part: number, whole: number): number {
  if (whole === 0 || part === 0) return 0;
  if (part >= whole) return 100;
  return Math.min(99, Math.max(1, Math.round((part / whole) * 100)));
}

/** The visible sentence, e.g. "You've answered 12 of 33 questions (36%)". */
export function bankProgressText({ answered, total, percent }: BankProgress): string {
  return `You've answered ${answered} of ${total} ${total === 1 ? "question" : "questions"} (${percent}%)`;
}
