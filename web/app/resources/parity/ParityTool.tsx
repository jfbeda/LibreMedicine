"use client";

import { useId, useRef, useState } from "react";
import {
  CURRENT_EXPLANATION,
  OUTCOME_TEXT,
  PARITY_WEEKS,
  countParity,
  explainPregnancy,
  formatParity,
  isBirth,
  makeParityCase,
  type Outcome,
  type ParityCase,
  type ParityResult,
  type PastPregnancy,
} from "@/lib/tools/parity";
import { newSeed } from "@/lib/tools/random";
import { parseScoreAnswer } from "@/lib/tools/score-input";
import { ToolModes } from "../ToolModes";

const MAX = 20;

const BOXES = [
  { key: "gravida", label: "Gravida (G)" },
  { key: "a", label: "Parity, first number (24 weeks or later)" },
  { key: "b", label: "Parity, second number (before 24 weeks)" },
] as const;

type BoxKey = (typeof BOXES)[number]["key"];

/** Gravida and both parts of parity, typed into three boxes. Give it a new key per case. */
function ParityAnswer({ checked, onCheck }: { checked: boolean; onCheck: (r: ParityResult) => void }) {
  const id = useId();
  const [text, setText] = useState<Record<BoxKey, string>>({ gravida: "", a: "", b: "" });
  const [problems, setProblems] = useState<Partial<Record<BoxKey, string>>>({});

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (checked) return;
    const found: Partial<Record<BoxKey, string>> = {};
    const values: Partial<Record<BoxKey, number>> = {};
    for (const { key } of BOXES) {
      const answer = parseScoreAnswer(text[key], MAX);
      if ("problem" in answer) found[key] = answer.problem.replace("a score", "a number");
      else values[key] = answer.value;
    }
    setProblems(found);
    if (Object.keys(found).length > 0) return;
    onCheck({ gravida: values.gravida!, a: values.a!, b: values.b! });
  }

  return (
    <form className="stack" onSubmit={submit} noValidate>
      <fieldset>
        <legend>What are her gravidity and parity? (written G P a+b)</legend>
        <div className="row parity-boxes">
          {BOXES.map(({ key, label }) => (
            <div key={key} className="field">
              <label htmlFor={`${id}-${key}`}>{label}</label>
              <input
                id={`${id}-${key}`}
                className="tool-score-input"
                type="text"
                inputMode="numeric"
                autoComplete="off"
                value={text[key]}
                readOnly={checked}
                aria-invalid={problems[key] ? true : undefined}
                aria-describedby={problems[key] ? `${id}-${key}-problem` : undefined}
                onChange={(e) => {
                  setText((t) => ({ ...t, [key]: e.target.value }));
                  if (problems[key]) setProblems((p) => ({ ...p, [key]: undefined }));
                }}
              />
              {problems[key] && (
                <p id={`${id}-${key}-problem`} className="field-error" role="alert">
                  {problems[key]}
                </p>
              )}
            </div>
          ))}
        </div>
      </fieldset>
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

/** Each pregnancy and how it counts. */
function Breakdown({ past, currentWeeks }: { past: PastPregnancy[]; currentWeeks: number | null }) {
  const result = countParity({ past, currentWeeks });
  return (
    <table className="tool-table">
      <thead>
        <tr>
          <th scope="col">Pregnancy</th>
          <th scope="col">How it counts</th>
        </tr>
      </thead>
      <tbody>
        {past.map((p, i) => (
          <tr key={i}>
            <th scope="row">
              {OUTCOME_TEXT[p.outcome]}
              {p.babies > 1 ? (p.babies === 2 ? " (twins)" : " (triplets)") : ""}, {p.weeks} weeks
            </th>
            <td>{explainPregnancy(p)}</td>
          </tr>
        ))}
        {currentWeeks !== null && (
          <tr>
            <th scope="row">This pregnancy{currentWeeks > 0 ? `, ${currentWeeks} weeks` : ""}</th>
            <td>{CURRENT_EXPLANATION}</td>
          </tr>
        )}
        <tr>
          <th scope="row">Total</th>
          <td>
            <strong>{formatParity(result)}</strong>: {result.gravida} pregnanc{result.gravida === 1 ? "y" : "ies"},{" "}
            {result.a} ended at {PARITY_WEEKS} weeks or later and {result.b} before.
          </td>
        </tr>
      </tbody>
    </table>
  );
}

function Practise() {
  const [current, setCurrent] = useState<ParityCase | null>(null);
  const [given, setGiven] = useState<ParityResult | null>(null);
  const [round, setRound] = useState(0);
  const [score, setScore] = useState({ right: 0, done: 0 });
  const feedback = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  function next() {
    setCurrent(makeParityCase(newSeed()));
    setGiven(null);
    setRound((r) => r + 1);
    requestAnimationFrame(() => heading.current?.focus());
  }

  function check(r: ParityResult) {
    if (!current) return;
    setGiven(r);
    const right = formatParity(r) === formatParity(current.answer);
    setScore((s) => ({ right: s.right + (right ? 1 : 0), done: s.done + 1 }));
    requestAnimationFrame(() => feedback.current?.focus());
  }

  if (!current) {
    return (
      <div className="stack">
        <p>
          You&apos;ll read a short obstetric history. Work out her gravidity and parity, then see how each pregnancy
          counts.
        </p>
        <p>
          <button type="button" className="button button-large" onClick={next}>
            Start practising
          </button>
        </p>
      </div>
    );
  }

  const right = given !== null && formatParity(given) === formatParity(current.answer);
  return (
    <div className="stack">
      <p className="small muted" aria-live="polite">
        {score.done > 0 ? `${score.right} of ${score.done} right so far` : ""}
      </p>
      <h2 ref={heading} tabIndex={-1}>
        Case
      </h2>
      <p>{current.intro}</p>
      {current.lines.length > 0 && (
        <ul>
          {current.lines.map((line, i) => (
            <li key={i}>{line}</li>
          ))}
        </ul>
      )}
      <ParityAnswer key={round} checked={given !== null} onCheck={check} />
      {given !== null && (
        <div className="stack">
          <div ref={feedback} tabIndex={-1} className={`notice ${right ? "notice-correct" : "notice-error"}`}>
            <p>
              <strong>{right ? "Right." : "Not quite."}</strong> She is {formatParity(current.answer)}
              {right ? "." : ` (you put ${formatParity(given)}).`}
            </p>
          </div>
          <Breakdown past={current.history.past} currentWeeks={current.history.currentWeeks} />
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

type Row = { outcome: Outcome; weeks: string; babies: 1 | 2 | 3 };

const OUTCOMES = Object.keys(OUTCOME_TEXT) as Outcome[];

function Calculator() {
  const id = useId();
  const [pregnant, setPregnant] = useState(false);
  const [rows, setRows] = useState<Row[]>([]);

  const set = (i: number, change: Partial<Row>) =>
    setRows((rs) => rs.map((r, j) => (j === i ? { ...r, ...change } : r)));

  const parsed = rows.map((r) => {
    const w = parseScoreAnswer(r.weeks, 45);
    return "value" in w ? { outcome: r.outcome, weeks: w.value, babies: isBirth(r.outcome) ? r.babies : 1 } : null;
  });
  const missing = parsed.filter((p) => p === null).length;
  const past = parsed.filter((p): p is PastPregnancy => p !== null);
  const result = countParity({ past, currentWeeks: pregnant ? 0 : null });

  return (
    <div className="stack">
      <label className="row">
        <input type="checkbox" checked={pregnant} onChange={(e) => setPregnant(e.target.checked)} />
        <span>She is pregnant now</span>
      </label>
      <h2>Past pregnancies</h2>
      {rows.length === 0 && <p className="muted">None added yet.</p>}
      {rows.map((r, i) => (
        <fieldset key={i}>
          <legend>Pregnancy {i + 1}</legend>
          <div className="row parity-boxes">
            <div className="field">
              <label htmlFor={`${id}-${i}-outcome`}>Outcome</label>
              <select
                id={`${id}-${i}-outcome`}
                value={r.outcome}
                onChange={(e) => set(i, { outcome: e.target.value as Outcome })}
              >
                {OUTCOMES.map((o) => (
                  <option key={o} value={o}>
                    {OUTCOME_TEXT[o]}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor={`${id}-${i}-weeks`}>Weeks when it ended</label>
              <input
                id={`${id}-${i}-weeks`}
                className="tool-score-input"
                type="text"
                inputMode="numeric"
                autoComplete="off"
                value={r.weeks}
                onChange={(e) => set(i, { weeks: e.target.value })}
              />
            </div>
            {isBirth(r.outcome) && (
              <div className="field">
                <label htmlFor={`${id}-${i}-babies`}>Babies</label>
                <select
                  id={`${id}-${i}-babies`}
                  value={r.babies}
                  onChange={(e) => set(i, { babies: Number(e.target.value) as 1 | 2 | 3 })}
                >
                  <option value={1}>One</option>
                  <option value={2}>Twins</option>
                  <option value={3}>Triplets</option>
                </select>
              </div>
            )}
          </div>
          <p>
            <button
              type="button"
              className="button button-secondary"
              onClick={() => setRows((rs) => rs.filter((_, j) => j !== i))}
            >
              Remove pregnancy {i + 1}
            </button>
          </p>
        </fieldset>
      ))}
      <p>
        <button
          type="button"
          className="button button-secondary"
          onClick={() => setRows((rs) => [...rs, { outcome: "live-birth", weeks: "", babies: 1 }])}
        >
          Add a past pregnancy
        </button>
      </p>
      <div className="notice" aria-live="polite">
        <p>
          <strong>{formatParity(result)}</strong>
          {missing > 0
            ? ` so far: add the weeks for ${missing === 1 ? "1 pregnancy" : `${missing} pregnancies`} to count ${
                missing === 1 ? "it" : "them"
              }.`
            : "."}
        </p>
      </div>
      {(past.length > 0 || pregnant) && <Breakdown past={past} currentWeeks={pregnant ? 0 : null} />}
    </div>
  );
}

/** The gravidity and parity tool (45.1): practise on obstetric histories, or work one out. */
export function ParityTool() {
  return (
    <ToolModes
      modes={[
        { label: "Practise", content: <Practise /> },
        { label: "Work it out", content: <Calculator /> },
      ]}
    />
  );
}
