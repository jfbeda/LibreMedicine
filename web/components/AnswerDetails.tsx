import { Paragraphs } from "@/components/Paragraphs";
import type { AnswerReveal } from "@/lib/questions/answer";

function difficultySource(reveal: AnswerReveal): string {
  const d = reveal.difficulty;
  if (d?.kind === "measured") return `from ${d.people} people's first answers`;
  if (d && d.votes > 0) return `author's estimate adjusted by ${d.votes} ${d.votes === 1 ? "vote" : "votes"}`;
  return "author's estimate";
}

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
          <dt>{reveal.difficulty?.kind === "measured" ? "Measured difficulty" : "Difficulty estimate"}</dt>
          <dd>
            {reveal.difficulty ? reveal.difficulty.level : reveal.difficultyEstimate} of 5{" "}
            <span className="muted">({difficultySource(reveal)})</span>
          </dd>
        </div>
        <div>
          <dt>Last reviewed</dt>
          <dd>{reveal.lastReviewed ?? "Never"}</dd>
        </div>
      </dl>
    </>
  );
}
