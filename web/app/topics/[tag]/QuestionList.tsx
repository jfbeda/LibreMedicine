import Link from "next/link";
import { Suspense } from "react";
import { AnsweredCue } from "@/components/AnsweredCue";

export type QuestionListItem = {
  id: string;
  difficulty: number;
  preview: string;
};

/** The questions in a topic. */
export function QuestionList({ tag, items }: { tag: string; items: QuestionListItem[] }) {
  return (
    <ul className="question-list">
      {items.map((item) => (
        <li key={item.id}>
          <Link href={`/questions/${item.id}?topic=${tag}`} className="card card-link">
            <span className="muted small">Difficulty {item.difficulty} of 5</span>
            <span>{item.preview}</span>
            {/* Your own attempts (25.3): streamed in after the list, so the list stays static. */}
            <Suspense fallback={null}>
              <AnsweredCue questionId={item.id} />
            </Suspense>
          </Link>
        </li>
      ))}
    </ul>
  );
}
