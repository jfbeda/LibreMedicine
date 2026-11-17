"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import type { OptionLetter } from "@/lib/questions/types";

/**
 * Lets the user pick an option and submit, then shows the result.
 * Right and wrong are shown with words and icons, not colour alone.
 * Answers are not saved yet (the attempts table is still to come).
 */
export function QuestionPlayer({
  options,
  answer,
  afterAnswer,
}: {
  options: [OptionLetter, string][];
  answer: OptionLetter;
  afterAnswer: ReactNode;
}) {
  const [selected, setSelected] = useState<OptionLetter | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const resultRef = useRef<HTMLParagraphElement>(null);

  // Move keyboard and screen-reader focus to the result once answered.
  useEffect(() => {
    if (submitted) resultRef.current?.focus();
  }, [submitted]);

  if (!submitted) {
    return (
      <form
        className="stack reading"
        onSubmit={(e) => {
          e.preventDefault();
          if (selected) setSubmitted(true);
        }}
      >
        <fieldset className="options">
          <legend className="visually-hidden">Choose one answer</legend>
          {options.map(([letter, text]) => (
            <label key={letter} className={`option${selected === letter ? " option-selected" : ""}`}>
              <input
                type="radio"
                name="answer"
                value={letter}
                checked={selected === letter}
                onChange={() => setSelected(letter)}
              />
              <span className="option-letter">{letter}</span>
              <span>{text}</span>
            </label>
          ))}
        </fieldset>
        <button type="submit" className="button button-wide" disabled={!selected}>
          Submit answer
        </button>
      </form>
    );
  }

  const correct = selected === answer;

  return (
    <div className="answered-layout">
      <div className="stack">
        <p
          ref={resultRef}
          tabIndex={-1}
          role="status"
          className={`notice ${correct ? "notice-correct" : "notice-error"}`}
        >
          <strong>
            <span aria-hidden="true">{correct ? "✓ " : "✗ "}</span>
            {correct ? "Correct." : "Incorrect."}
          </strong>{" "}
          You chose {selected}.{!correct && ` The answer is ${answer}.`}
        </p>

        <ul className="options options-answered">
          {options.map(([letter, text]) => {
            const isAnswer = letter === answer;
            const isChosenWrong = letter === selected && !isAnswer;
            return (
              <li
                key={letter}
                className={`option${isAnswer ? " option-answer" : ""}${isChosenWrong ? " option-wrong" : ""}`}
              >
                <span className="option-letter">{letter}</span>
                <span>{text}</span>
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
              </li>
            );
          })}
        </ul>
      </div>

      <div className="stack">{afterAnswer}</div>
    </div>
  );
}
