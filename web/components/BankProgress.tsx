import { bankProgressText, type BankProgress as Progress } from "@/lib/progress/bank";

/**
 * How much of the bank the person has answered (26.3). Shown only on My progress
 * (33.2: the owner found a strip on every page too obtrusive).
 */
export function BankProgress({ progress }: { progress: Progress }) {
  if (progress.total === 0) return null;
  return (
    <div className="bank-progress small">
      <label htmlFor="bank-progress-bar">{bankProgressText(progress)}</label>
      <progress id="bank-progress-bar" max={progress.total} value={progress.answered} />
    </div>
  );
}
