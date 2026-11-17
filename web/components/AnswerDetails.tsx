import { Paragraphs } from "@/components/Paragraphs";
import type { AnswerReveal } from "@/lib/questions/answer";

/** Explanation, references and question details, shown after answering. */
export function AnswerDetails({ reveal }: { reveal: AnswerReveal }) {
  return (
    <>
      <section aria-labelledby="explanation">
        <h2 id="explanation">Explanation</h2>
        <Paragraphs text={reveal.explanation} />
      </section>

      <section aria-labelledby="references">
        <h2 id="references">References</h2>
        {reveal.references.length > 0 ? (
          <ul>
            {reveal.references.map((r, i) => (
              <li key={i}>
                {r.url ? <a href={r.url}>{r.title}</a> : r.title} ({r.publisher}
                {r.year ? `, ${r.year}` : ""})
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">No reference yet.</p>
        )}
      </section>

      <dl className="details small">
        <div>
          <dt>Location</dt>
          <dd>{reveal.location}</dd>
        </div>
        <div>
          <dt>Exam</dt>
          <dd>{reveal.exam}</dd>
        </div>
        <div>
          <dt>Author&apos;s difficulty estimate</dt>
          <dd>{reveal.difficultyEstimate} of 5</dd>
        </div>
        <div>
          <dt>Last reviewed</dt>
          <dd>{reveal.lastReviewed ?? "Never"}</dd>
        </div>
      </dl>
    </>
  );
}
