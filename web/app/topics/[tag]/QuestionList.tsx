import Link from "next/link";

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
          </Link>
        </li>
      ))}
    </ul>
  );
}
