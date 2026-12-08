import Link from "next/link";
import { getMyAttempts } from "@/lib/progress/data";
import { answeredIds } from "@/lib/progress/answered";
import { bankProgress, bankProgressText } from "@/lib/progress/bank";
import { getListedQuestions } from "@/lib/questions/data";

/**
 * A slim strip under the header for signed-in people: how much of the bank they've
 * answered (26.3). Uses the page's shared attempts query (React cache) and the cached
 * bank, and streams in behind Suspense in the layout, so it never holds a page up.
 * Logged-out visitors (and anyone whose answers can't be read) see nothing.
 */
export async function BankProgress() {
  const mine = await getMyAttempts();
  if (!mine.ok) return null;
  const { questions } = await getListedQuestions();
  const progress = bankProgress(
    answeredIds(mine.attempts),
    questions.map((q) => q.id),
  );
  if (progress.total === 0) return null;
  return (
    <div className="bank-progress">
      <div className="container wide bank-progress-inner small">
        <label htmlFor="bank-progress-bar">{bankProgressText(progress)}</label>
        <progress id="bank-progress-bar" max={progress.total} value={progress.answered} />
        <Link href="/progress" className="muted">
          Your progress
        </Link>
      </div>
    </div>
  );
}
