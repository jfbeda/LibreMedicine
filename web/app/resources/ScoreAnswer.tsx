"use client";

import { useId, useState } from "react";
import { parseScoreAnswer } from "@/lib/tools/score-input";

/**
 * A typed score answer for the APGAR and Bishop's practice (44.1): a number box and
 * "Check my answer". Give it a new key for each case so the box starts empty.
 */
export function ScoreAnswer({
  label,
  max,
  checked,
  onCheck,
}: {
  label: string;
  max: number;
  checked: boolean;
  onCheck: (value: number) => void;
}) {
  const id = useId();
  const [text, setText] = useState("");
  const [problem, setProblem] = useState<string | null>(null);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (checked) return;
    const answer = parseScoreAnswer(text, max);
    if ("problem" in answer) {
      setProblem(answer.problem);
      return;
    }
    setProblem(null);
    onCheck(answer.value);
  }

  return (
    <form className="stack" onSubmit={submit} noValidate>
      <div className="field">
        <label htmlFor={`${id}-score`}>
          {label} <span className="muted small">(0 to {max})</span>
        </label>
        <input
          id={`${id}-score`}
          className="tool-score-input"
          type="text"
          inputMode="numeric"
          autoComplete="off"
          value={text}
          readOnly={checked}
          aria-invalid={problem ? true : undefined}
          aria-describedby={problem ? `${id}-problem` : undefined}
          onChange={(e) => {
            setText(e.target.value);
            if (problem) setProblem(null);
          }}
        />
        {problem && (
          <p id={`${id}-problem`} className="field-error" role="alert">
            {problem}
          </p>
        )}
      </div>
      {!checked && (
        <p>
          <button type="submit" className="button">
            Check my answer
          </button>
        </p>
      )}
    </form>
  );
}
