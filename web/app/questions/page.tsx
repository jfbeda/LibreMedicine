import type { Metadata } from "next";
import { Suspense } from "react";
import { answeredIds } from "@/lib/progress/answered";
import { getMyAttempts } from "@/lib/progress/data";
import { getAnswerStatsOrNull } from "@/lib/quality/data";
import { getListedQuestions } from "@/lib/questions/data";
import { mostAnswered } from "@/lib/questions/most-answered";
import { MostAnsweredList } from "./MostAnsweredList";

export const metadata: Metadata = { title: "Questions · LibreMedicine" };

/**
 * Every listed question, most answered first (24.10). Hidden, out-of-rotation and
 * deleted questions are left out (getListedQuestions). The totals read the session,
 * so this renders inside Suspense.
 */
async function Questions() {
  const [{ questions }, stats, mine] = await Promise.all([
    getListedQuestions(),
    getAnswerStatsOrNull(),
    getMyAttempts(),
  ]);
  // Your own answers (25.3), so the list can mark them; none when logged out.
  const rows = mostAnswered(questions, stats, mine.ok ? answeredIds(mine.attempts) : new Set());
  return (
    <>
      <p className="muted">
        {rows.length} {rows.length === 1 ? "question" : "questions"}
        {stats
          ? ", most answered first. Each person counts once."
          : ". How many people answered each isn't available right now, so they're in alphabetical order of their id."}
      </p>
      <MostAnsweredList rows={rows} />
    </>
  );
}

export default function QuestionsPage() {
  return (
    <main className="container stack">
      <h1>Questions</h1>
      <Suspense fallback={<p className="muted">Loading the questions…</p>}>
        <Questions />
      </Suspense>
    </main>
  );
}
