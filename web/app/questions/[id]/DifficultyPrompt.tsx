"use client";

import { useState, useTransition } from "react";
import { voteDifficulty } from "./actions";

const LEVELS = ["Very easy", "Easy", "Medium", "Hard", "Very hard"];

/** "How hard was this?" asked while a question has few answers. One click records it. */
export function DifficultyPrompt({ questionId }: { questionId: string }) {
  const [state, setState] = useState<"open" | "done" | "dismissed">("open");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (state === "dismissed") return null;
  if (state === "done") {
    return (
      <p role="status" className="muted">
        Thanks, that helps set this question&apos;s difficulty.
      </p>
    );
  }

  return (
    <div className="card stack" role="group" aria-labelledby={`difficulty-${questionId}`}>
      <p id={`difficulty-${questionId}`} className="row spread" style={{ margin: 0 }}>
        <strong>How hard was this question?</strong>
        <span className="muted small">(optional)</span>
      </p>
      <div className="row">
        {LEVELS.map((label, i) => (
          <button
            key={label}
            type="button"
            className="button button-secondary"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                setError(null);
                const result = await voteDifficulty(questionId, i + 1);
                if (result.ok) setState("done");
                else setError(result.error);
              })
            }
          >
            {label}
          </button>
        ))}
        <button type="button" className="button button-secondary" onClick={() => setState("dismissed")}>
          Skip
        </button>
      </div>
      {error && (
        <p role="alert" className="notice notice-error">
          <strong>Error: </strong>
          {error}
        </p>
      )}
    </div>
  );
}
