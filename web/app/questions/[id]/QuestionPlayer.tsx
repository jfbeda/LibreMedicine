"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { AnswerDetails } from "@/components/AnswerDetails";
import type { AnswerReveal } from "@/lib/questions/answer";
import type { OptionLetter } from "@/lib/questions/types";
import { getAnswerExtras, submitAnswer } from "./actions";
import { AnsweredOptions } from "./AnsweredOptions";
import { DifficultyPrompt } from "./DifficultyPrompt";
import { RatingPrompt } from "./RatingPrompt";

/**
 * Lets the user pick an option and submit. The server checks the answer, saves the
 * attempt and sends back the result with the explanation; the extras follow.
 * Right and wrong are shown with words and icons, not colour alone.
 */
export function QuestionPlayer({ questionId, options }: { questionId: string; options: [OptionLetter, string][] }) {
  const [selected, setSelected] = useState<OptionLetter | null>(null);
  const [reveal, setReveal] = useState<AnswerReveal | null>(null);
  const [saved, setSaved] = useState(true);
  const [askRating, setAskRating] = useState(false);
  const [askDifficulty, setAskDifficulty] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const resultRef = useRef<HTMLParagraphElement>(null);

  // Move keyboard and screen-reader focus to the result once answered (not again when
  // the extras arrive, which would pull focus back from wherever the user has moved it).
  const answered = reveal !== null;
  useEffect(() => {
    if (answered) resultRef.current?.focus();
  }, [answered]);

  function submit() {
    if (!selected) return;
    setError(null);
    startTransition(async () => {
      try {
        const result = await submitAnswer(questionId, selected);
        if (result.ok) {
          setReveal(result.reveal);
          setSaved(result.saved);
          void loadExtras();
        } else {
          setError(result.error);
        }
      } catch {
        setError("Something went wrong checking your answer. Please try again.");
      }
    });
  }

  // Right or wrong shows straight away; the answer bars, measured difficulty and the
  // occasional prompts follow when they arrive (task 23.1). If they fail, they're left out.
  async function loadExtras() {
    try {
      const extras = await getAnswerExtras(questionId);
      setReveal((r) => (r ? { ...r, distribution: extras.distribution, difficulty: extras.difficulty ?? r.difficulty } : r));
      setAskRating(extras.askRating);
      setAskDifficulty(extras.askDifficulty);
    } catch {
      // Nothing to show: the result and explanation are already on screen.
    }
  }

  if (!reveal) {
    return (
      <form
        className="stack reading"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <fieldset className="options" disabled={pending}>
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
        {error && (
          <p role="alert" className="notice notice-error">
            <strong>Error: </strong>
            {error}
          </p>
        )}
        <button type="submit" className="button button-wide" disabled={!selected || pending}>
          {pending ? "Checking…" : "Submit answer"}
        </button>
      </form>
    );
  }

  const { correct, chosen, answer, distribution } = reveal;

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
          You chose {chosen}.{!correct && ` The answer is ${answer}.`}
        </p>

        <AnsweredOptions options={options} chosen={chosen} answer={answer} distribution={distribution} />

        {askRating && <RatingPrompt questionId={questionId} />}
        {askDifficulty && <DifficultyPrompt questionId={questionId} />}

        {!saved && (
          <p className="muted small">
            Your answer couldn&apos;t be saved this time, so it won&apos;t count towards your progress.
          </p>
        )}
      </div>

      <div className="stack">
        <AnswerDetails reveal={reveal} />
        <p className="row">
          <Link href={`/questions/${questionId}/edit`} className="button button-secondary">
            Edit question
          </Link>
          <span className="muted small">Spotted a mistake or a clearer way to put it? Anyone can improve it.</span>
        </p>
      </div>
    </div>
  );
}
