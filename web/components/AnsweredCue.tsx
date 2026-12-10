import { answeredIds, previousAttemptNote } from "@/lib/progress/answered";
import { getMyAttempts } from "@/lib/progress/data";
import { RevisitBars } from "@/app/questions/[id]/RevisitBars";

/** The quiet "✓ Answered" cue in a question list (25.3); the tick is decorative, the word carries it. */
export function AnsweredBadge() {
  return (
    <span className="answered-cue small">
      <span aria-hidden="true">✓ </span>Answered
    </span>
  );
}

/**
 * "✓ Answered" if the signed-in person has answered this question before. Reads their
 * attempts (one cached query per page however many cues), so render it inside Suspense.
 * Nothing for logged-out visitors.
 */
export async function AnsweredCue({ questionId }: { questionId: string }) {
  const mine = await getMyAttempts();
  if (!mine.ok || !answeredIds(mine.attempts).has(questionId)) return null;
  return <AnsweredBadge />;
}

/**
 * On the question page, before answering: "You answered this before, on 3 Dec 2026.",
 * with a way to see how others answered without answering again (39.6). Inside Suspense.
 */
export async function PreviousAttempt({ questionId }: { questionId: string }) {
  const mine = await getMyAttempts();
  if (!mine.ok) return null;
  const note = previousAttemptNote(mine.attempts, questionId);
  if (!note) return null;
  return (
    <div className="stack previous-attempt">
      <p className="small muted">{note}</p>
      <RevisitBars questionId={questionId} />
    </div>
  );
}
