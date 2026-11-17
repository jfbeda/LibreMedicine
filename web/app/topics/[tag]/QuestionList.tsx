import Link from "next/link";
import { ReviewBadge } from "@/components/ReviewBadge";

export type QuestionListItem = {
  id: string;
  reviewed: boolean;
  difficulty: number;
  preview: string;
};

/** The questions in a topic, each tagged Reviewed or Not reviewed. */
export function QuestionList({ tag, items }: { tag: string; items: QuestionListItem[] }) {
  return (
    <ul className="question-list">
      {items.map((item) => (
        <li key={item.id}>
          <Link href={`/questions/${item.id}?topic=${tag}`} className="card card-link">
            <span className="row spread small">
              <ReviewBadge reviewed={item.reviewed} />
              <span className="muted">Difficulty {item.difficulty} of 5</span>
            </span>
            <span>{item.preview}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
