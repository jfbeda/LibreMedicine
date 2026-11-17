import { getMyAttempts } from "@/lib/progress/data";
import { latestAttempts, topicProgress } from "@/lib/progress/summary";
import { getAllQuestions } from "@/lib/questions/data";
import { topicLabel } from "@/lib/questions/topics";

/** "3 answered · 2 correct" for one topic card. Reads the user's attempts, so render it inside Suspense. */
export async function TopicCardProgress({ tag }: { tag: string }) {
  const [questions, mine] = await Promise.all([getAllQuestions(), getMyAttempts()]);
  if (!mine.ok) return null;
  const t = topicProgress(questions, latestAttempts(mine.attempts), { tag, label: topicLabel(tag) ?? tag });
  return (
    <span className="small">{t.answered === 0 ? "Not started" : `${t.answered} answered · ${t.correct} correct`}</span>
  );
}
