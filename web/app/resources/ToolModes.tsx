"use client";

import { useState, type ReactNode } from "react";

/**
 * The two parts of each practice tool (43.1 to 43.3), switched with toggle buttons. Both
 * stay mounted, so switching keeps a practice score and anything typed. `shared` sits
 * between the buttons and the parts (e.g. the ABG tool's kPa/mmHg choice).
 */
export function ToolModes({ modes, shared }: { modes: { label: string; content: ReactNode }[]; shared?: ReactNode }) {
  const [current, setCurrent] = useState(0);
  return (
    <div className="stack">
      <div className="row tool-modes" role="group" aria-label="What to do">
        {modes.map((m, i) => (
          <button
            key={m.label}
            type="button"
            className={`button${current === i ? "" : " button-secondary"}`}
            aria-pressed={current === i}
            onClick={() => setCurrent(i)}
          >
            {m.label}
          </button>
        ))}
      </div>
      {shared}
      {modes.map((m, i) => (
        <section key={m.label} aria-label={m.label} hidden={current !== i}>
          {m.content}
        </section>
      ))}
    </div>
  );
}
