import Link from "next/link";
import { accuracy, TAG_PROGRESS_MIN_ANSWERED, type TopicProgress } from "@/lib/progress/summary";

/**
 * "By tag, weakest first" on the Progress page (tasks 20.9 and 23.2): the tags you've
 * answered most questions in. Until a tag has enough answers, says what's needed.
 */
export function TagProgressTable({ rows }: { rows: TopicProgress[] }) {
  if (rows.length === 0) {
    return (
      <section aria-labelledby="by-tag">
        <h2 id="by-tag">By tag</h2>
        <p className="muted">
          Answer at least {TAG_PROGRESS_MIN_ANSWERED} questions with the same tag to see how you&apos;re doing in it.
        </p>
      </section>
    );
  }
  return (
    <section aria-labelledby="by-tag">
      <h2 id="by-tag">By tag, weakest first</h2>
      <p className="muted small">
        The tags you&apos;ve answered most questions in (at least {TAG_PROGRESS_MIN_ANSWERED} each).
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
