import Link from "next/link";
import { accuracy, TAG_PROGRESS_MIN_ANSWERED, type TopicProgress } from "@/lib/progress/summary";

/** "Your tags" on the Progress page (task 20.9). Renders nothing until a tag has enough answers. */
export function TagProgressTable({ rows }: { rows: TopicProgress[] }) {
  if (rows.length === 0) return null;
  return (
    <section aria-labelledby="your-tags">
      <h2 id="your-tags">Your tags</h2>
      <p className="muted small">
        The other tags you&apos;ve answered most questions in (at least {TAG_PROGRESS_MIN_ANSWERED} each).
      </p>
      <div className="table-wrap">
        <table className="tag-progress">
          <thead>
            <tr>
              <th scope="col">Tag</th>
              <th scope="col">Answered</th>
              <th scope="col">Correct</th>
              <th scope="col">Accuracy</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((t) => (
              <tr key={t.tag}>
                <th scope="row">
                  <Link href={`/topics/${t.tag}`}>{t.label}</Link>
                </th>
                <td>
                  {t.answered} <span className="muted small">of {t.total}</span>
                </td>
                <td>{t.correct}</td>
                <td>{Math.round(accuracy(t) * 100)}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
