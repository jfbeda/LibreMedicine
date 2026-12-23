"use client";

import { useId, useRef, useState } from "react";
import {
  APGAR_NOTE,
  APGAR_SIGNS,
  apgarMeaning,
  makeApgarCase,
  type ApgarCase,
  type ApgarScore,
  type ApgarScores,
  type ApgarSignId,
} from "@/lib/tools/apgar";
import { newSeed } from "@/lib/tools/random";
import { ToolModes } from "../ToolModes";

/** Each sign, what earned its points, and the total. */
function Breakdown({ scores }: { scores: ApgarScores }) {
  const total = APGAR_SIGNS.reduce((sum, s) => sum + scores[s.id], 0);
  return (
    <table className="tool-table">
      <thead>
        <tr>
          <th scope="col">Sign</th>
          <th scope="col">Finding</th>
          <th scope="col">Points</th>
        </tr>
      </thead>
      <tbody>
        {APGAR_SIGNS.map((s) => (
          <tr key={s.id}>
            <th scope="row">
              {s.name} <span className="muted small">({s.what})</span>
            </th>
            <td>{s.criteria[scores[s.id]]}</td>
            <td>{scores[s.id]}</td>
          </tr>
        ))}
        <tr>
          <th scope="row" colSpan={2}>
            Total
          </th>
          <td>
            <strong>{total}</strong>
          </td>
        </tr>
      </tbody>
    </table>
  );
}

function Practise() {
  const [current, setCurrent] = useState<ApgarCase | null>(null);
  const [chosen, setChosen] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const [score, setScore] = useState({ right: 0, done: 0 });
  const feedback = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const id = useId();

  function next() {
    setCurrent(makeApgarCase(newSeed()));
    setChosen(null);
    setChecked(false);
    requestAnimationFrame(() => heading.current?.focus());
  }

  function check() {
    if (!current || chosen === null) return;
    setChecked(true);
    setScore((s) => ({ right: s.right + (chosen === current.total ? 1 : 0), done: s.done + 1 }));
    requestAnimationFrame(() => feedback.current?.focus());
  }

  if (!current) {
    return (
      <div className="stack">
        <p>You&apos;ll read a short description of a newborn. Work out the APGAR score, then see how each sign scores.</p>
        <p>
          <button type="button" className="button button-large" onClick={next}>
            Start practising
          </button>
        </p>
      </div>
    );
  }

  const right = chosen === current.total;
  return (
    <div className="stack">
      <p className="small muted" aria-live="polite">
        {score.done > 0 ? `${score.right} of ${score.done} right so far` : ""}
      </p>
      <h2 ref={heading} tabIndex={-1}>
        Case
      </h2>
      <p>{current.text}</p>
      <fieldset disabled={checked}>
        <legend>What is the APGAR score?</legend>
        <div className="row tool-number-choices">
          {Array.from({ length: 11 }, (_, n) => (
            <label key={n} className="row">
              <input type="radio" name={`${id}-total`} value={n} checked={chosen === n} onChange={() => setChosen(n)} />
              <span>{n}</span>
            </label>
          ))}
        </div>
      </fieldset>
      {!checked ? (
        <p>
          <button type="button" className="button" onClick={check} disabled={chosen === null}>
            Check my answer
          </button>
        </p>
      ) : (
        <div className="stack">
          <div ref={feedback} tabIndex={-1} className={`notice ${right ? "notice-correct" : "notice-error"}`}>
            <p>
              <strong>{right ? "Right." : "Not quite."}</strong> The score is {current.total}.{" "}
              {apgarMeaning(current.total).text}
            </p>
          </div>
          <Breakdown scores={current.scores} />
          <p className="small muted">{APGAR_NOTE}</p>
          <p>
            <button type="button" className="button" onClick={next}>
              Next case
            </button>
          </p>
        </div>
      )}
    </div>
  );
}

function Scorer() {
  const id = useId();
  const [scores, setScores] = useState<Partial<Record<ApgarSignId, ApgarScore>>>({});
  const chosen = APGAR_SIGNS.filter((s) => scores[s.id] !== undefined).length;
  const total = APGAR_SIGNS.reduce((sum, s) => sum + (scores[s.id] ?? 0), 0);
  const complete = chosen === APGAR_SIGNS.length;
  return (
    <div className="stack">
      {APGAR_SIGNS.map((s) => (
        <fieldset key={s.id}>
          <legend>
            {s.name} <span className="muted small">({s.what})</span>
          </legend>
          <div className="stack tool-choices">
            {s.criteria.map((text, n) => (
              <label key={n} className="row">
                <input
                  type="radio"
                  name={`${id}-${s.id}`}
                  value={n}
                  checked={scores[s.id] === n}
                  onChange={() => setScores((v) => ({ ...v, [s.id]: n as ApgarScore }))}
                />
                <span>
                  {text} <span className="muted small">({n})</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      ))}
      <div className="notice" aria-live="polite">
        {complete ? (
          <p>
            <strong>APGAR score {total}.</strong> {apgarMeaning(total).text}
          </p>
        ) : (
          <p>
            {total} so far ({chosen} of {APGAR_SIGNS.length} signs chosen).
          </p>
        )}
      </div>
      <p className="small muted">{APGAR_NOTE}</p>
      {chosen > 0 && (
        <p>
          <button type="button" className="button button-secondary" onClick={() => setScores({})}>
            Start again
          </button>
        </p>
      )}
    </div>
  );
}

/** The APGAR tool (43.2): practise on described newborns, or score one sign by sign. */
export function ApgarTool() {
  return (
    <ToolModes
      modes={[
        { label: "Practise", content: <Practise /> },
        { label: "Score a baby", content: <Scorer /> },
      ]}
    />
  );
}
