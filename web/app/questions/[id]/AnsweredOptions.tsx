import { Paragraphs } from "@/components/Paragraphs";
import type { AnswerDistribution } from "@/lib/questions/distribution";
import { MIN_RESPONSES } from "@/lib/questions/distribution";
import type { OptionLetter, Reference } from "@/lib/questions/types";

/**
 * The options after answering: the correct answer and a wrong choice are marked
 * with words and icons, and once enough people have answered, a bar in each
 * option fills to the share who chose it, with the percentage as text (18.3).
 * Each option's own reason, if the question has one, sits directly under it (26.5),
 * so it stays with its option whatever letter that ends up with.
 */
export function AnsweredOptions({
  options,
  chosen,
  answer,
  distribution,
  reasons,
  references = [],
}: {
  options: [OptionLetter, string][];
  chosen: OptionLetter;
  answer: OptionLetter;
  distribution?: AnswerDistribution;
  /** Why each option is right or wrong (26.5), by letter; placeholders already filled in. */
  reasons?: Partial<Record<OptionLetter, string>>;
  /** The question's references, so \cite{n} in a reason links to them (26.6), and to their points (47.1). */
  references?: Reference[];
}) {
  const showShares = distribution !== undefined && distribution.total >= MIN_RESPONSES;
  return (
    <>
      <ul className="options">
        {options.map(([letter, text]) => {
          const isAnswer = letter === answer;
          const isChosenWrong = letter === chosen && !isAnswer;
          const share = showShares ? (distribution.percents[letter] ?? 0) : null;
          const reason = reasons?.[letter]?.trim();
          return (
            <li key={letter} className="option-item">
              <div
                className={`option${isAnswer ? " option-answer" : ""}${isChosenWrong ? " option-wrong" : ""}${share !== null ? " option-with-share" : ""}`}
              >
                {share !== null && <span className="option-bar" style={{ width: `${share}%` }} aria-hidden="true" />}
                <span className="option-letter">{letter}</span>
                <span className="option-text">{text}</span>
                {(isAnswer || isChosenWrong || share !== null) && (
                  <span className="option-end">
                    {isAnswer && (
                      <span className="option-mark">
                        <span aria-hidden="true">✓ </span>Answer
                      </span>
                    )}
                    {isChosenWrong && (
                      <span className="option-mark">
                        <span aria-hidden="true">✗ </span>Your answer
                      </span>
                    )}
                    {share !== null && (
                      <span className="option-share">
                        {share}%<span className="visually-hidden"> of people chose this</span>
                      </span>
                    )}
                  </span>
                )}
              </div>
              {reason && (
                <div className="option-reason small">
                  <span className="visually-hidden">
                    Why {letter} is {isAnswer ? "right" : "wrong"}:{" "}
                  </span>
                  <Paragraphs text={reason} references={references} />
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {distribution !== undefined && (
        <p className="muted small">
          {showShares
            ? `Bars show how ${distribution.total} people answered (each person's first answer).`
            : "Not enough answers yet to show how others answered."}
        </p>
      )}
    </>
  );
}
