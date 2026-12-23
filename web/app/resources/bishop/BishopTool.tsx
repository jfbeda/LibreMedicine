"use client";

import { useId, useRef, useState } from "react";
import {
  BISHOP_MAX,
  bishopItems,
  bishopMeaning,
  makeBishopCase,
  type BishopCase,
  type BishopItemId,
  type BishopPoints,
  type BishopVersion,
} from "@/lib/tools/bishop";
import { newSeed } from "@/lib/tools/random";
import { ToolModes } from "../ToolModes";

function VersionChoice({ version, onChange }: { version: BishopVersion; onChange: (v: BishopVersion) => void }) {
  return (
    <fieldset>
      <legend>Score the cervix by</legend>
      <div className="row">
        {(
          [
            ["modified", "Length (modified score, used in the UK)"],
            ["original", "Effacement (original score)"],
          ] as const
        ).map(([v, label]) => (
          <label key={v} className="row">
            <input type="radio" name="bishop-version" value={v} checked={version === v} onChange={() => onChange(v)} />
            <span>{label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function Breakdown({ points, version }: { points: BishopPoints; version: BishopVersion }) {
  const items = bishopItems(version);
  const total = items.reduce((sum, item) => sum + points[item.id], 0);
  return (
    <table className="tool-table">
      <thead>
        <tr>
          <th scope="col">Finding</th>
          <th scope="col">Band</th>
          <th scope="col">Points</th>
        </tr>
      </thead>
      <tbody>
        {items.map((item) => (
          <tr key={item.id}>
            <th scope="row">{item.name}</th>
            <td>{item.options[points[item.id]]}</td>
            <td>{points[item.id]}</td>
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

function Practise({ version }: { version: BishopVersion }) {
  const [current, setCurrent] = useState<BishopCase | null>(null);
  const [chosen, setChosen] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const [score, setScore] = useState({ right: 0, done: 0 });
  const feedback = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const id = useId();

  function next() {
    setCurrent(makeBishopCase(newSeed(), version));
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
        <p>You&apos;ll read the findings of a vaginal examination before induction. Work out the Bishop&apos;s score.</p>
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
      {current.version !== version && (
        <p className="small muted">
          This case uses {current.version === "modified" ? "cervical length" : "effacement"}; the next will use your
          new choice.
        </p>
      )}
      <fieldset disabled={checked}>
        <legend>What is the Bishop&apos;s score?</legend>
        <div className="row tool-number-choices">
          {Array.from({ length: BISHOP_MAX + 1 }, (_, n) => (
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
              {bishopMeaning(current.total).text}
            </p>
          </div>
          <Breakdown points={current.points} version={current.version} />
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

function Scorer({ version }: { version: BishopVersion }) {
  const id = useId();
  const [points, setPoints] = useState<Partial<BishopPoints>>({});
  const items = bishopItems(version);
  const chosen = items.filter((item) => points[item.id] !== undefined).length;
  const total = items.reduce((sum, item) => sum + (points[item.id] ?? 0), 0);
  const complete = chosen === items.length;
  return (
    <div className="stack">
      {items.map((item) => (
        <fieldset key={item.id}>
          <legend>{item.name}</legend>
          <div className="stack tool-choices">
            {item.options.map((text, n) => (
              <label key={n} className="row">
                <input
                  type="radio"
                  name={`${id}-${item.id}`}
                  value={n}
                  checked={points[item.id] === n}
                  onChange={() => setPoints((v) => ({ ...v, [item.id as BishopItemId]: n }))}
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
            <strong>
              Bishop&apos;s score {total} out of {BISHOP_MAX}.
            </strong>{" "}
            {bishopMeaning(total).text}
          </p>
        ) : (
          <p>
            {total} so far ({chosen} of {items.length} findings chosen).
          </p>
        )}
      </div>
      {chosen > 0 && (
        <p>
          <button type="button" className="button button-secondary" onClick={() => setPoints({})}>
            Start again
          </button>
        </p>
      )}
    </div>
  );
}

/** The Bishop's score tool (43.3): practise on described examinations, or score one finding by finding. */
export function BishopTool() {
  const [version, setVersion] = useState<BishopVersion>("modified");
  return (
    <ToolModes
      shared={<VersionChoice version={version} onChange={setVersion} />}
      modes={[
        { label: "Practise", content: <Practise version={version} /> },
        { label: "Score an examination", content: <Scorer version={version} /> },
      ]}
    />
  );
}
