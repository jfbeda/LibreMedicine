import { Paragraphs } from "@/components/Paragraphs";
import { ReferenceList } from "@/components/ReferenceList";
import type { AnswerReveal } from "@/lib/questions/answer";

function difficultySource(reveal: AnswerReveal): string {
  const d = reveal.difficulty;
  if (d?.kind === "measured") return `from ${d.people} people's first answers`;
  return "author's estimate";
}

/** Explanation, references and question details, shown after answering. */
export function AnswerDetails({ reveal }: { reveal: AnswerReveal }) {
  return (
    <>
      {/* A question may have no explanation when every wrong option has its own reason (36.8). */}
      {reveal.explanation.trim() && (
        <section aria-labelledby="explanation">
          <h2 id="explanation">Explanation</h2>
          <Paragraphs text={reveal.explanation} optionLines referenceCount={reveal.references.length} />
        </section>
      )}

      <section aria-labelledby="references">
        <h2 id="references">References</h2>
        {reveal.references.length > 0 ? (
          <ReferenceList references={reveal.references} />
        ) : (
          <p className="muted">No reference yet.</p>
        )}
      </section>

      <dl className="details small">
        {reveal.location && (
          <div>
            <dt>Location</dt>
            <dd>{reveal.location}</dd>
          </div>
        )}
        {reveal.exam && (
          <div>
            <dt>Exam</dt>
            <dd>{reveal.exam}</dd>
          </div>
        )}
        <div>
          <dt>{reveal.difficulty?.kind === "measured" ? "Measured difficulty" : "Difficulty estimate"}</dt>
          <dd>
            {reveal.difficulty ? reveal.difficulty.level : reveal.difficultyEstimate} of 5{" "}
            <span className="muted">({difficultySource(reveal)})</span>
          </dd>
        </div>
      </dl>
    </>
  );
}
