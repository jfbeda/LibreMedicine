import type { AnswerDistribution } from "@/lib/questions/distribution";
import { MIN_RESPONSES } from "@/lib/questions/distribution";
import type { OptionLetter } from "@/lib/questions/types";

/**
 * The options after answering: the correct answer and a wrong choice are marked
 * with words and icons, and once enough people have answered, a bar in each
 * option fills to the share who chose it, with the percentage as text (18.3).
 */
export function AnsweredOptions({
  options,
  chosen,
  answer,
  distribution,
}: {
  options: [OptionLetter, string][];
  chosen: OptionLetter;
  answer: OptionLetter;
  distribution?: AnswerDistribution;
}) {
  const showShares = distribution !== undefined && distribution.total >= MIN_RESPONSES;
  return (
    <>
      <ul className="options">
        {options.map(([letter, text]) => {
          const isAnswer = letter === answer;
          const isChosenWrong = letter === chosen && !isAnswer;
          const share = showShares ? (distribution.percents[letter] ?? 0) : null;
          return (
            <li
              key={letter}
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
