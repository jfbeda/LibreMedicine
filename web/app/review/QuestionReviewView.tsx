import { ReviewBadge } from "@/components/ReviewBadge";
import { AnswerDetails } from "@/components/AnswerDetails";
import { Paragraphs } from "@/components/Paragraphs";
import { checkAnswer } from "@/lib/questions/answer";
import { topicsOf } from "@/lib/questions/topics";
import { isReviewed, optionEntries, type Question } from "@/lib/questions/types";

/** A full question with its answer, explanation and references, for reviewers. */
export function QuestionReviewView({ question }: { question: Question }) {
  const reveal = checkAnswer(question, question.answer)!;
  return (
    <div className="answered-layout">
      <div className="stack">
        <p className="row small">
          <ReviewBadge reviewed={isReviewed(question)} />
          <span className="muted">
            {question.id} ·{" "}
            {topicsOf(question)
              .map((t) => t.label)
              .join(", ")}{" "}
            · tags: {question.tags.join(", ")}
          </span>
        </p>
        <div className="stem">
          <Paragraphs text={question.stem} />
        </div>
        <ul className="options">
          {optionEntries(question).map(([letter, text]) => (
            <li key={letter} className={`option${letter === question.answer ? " option-answer" : ""}`}>
              <span className="option-letter">{letter}</span>
              <span>{text}</span>
              {letter === question.answer && (
                <span className="option-mark">
                  <span aria-hidden="true">✓ </span>Answer
                </span>
              )}
            </li>
          ))}
        </ul>
        <p className="small muted">Credited to: {question.author}</p>
      </div>
      <div className="stack">
        <AnswerDetails reveal={reveal} />
      </div>
    </div>
  );
}
