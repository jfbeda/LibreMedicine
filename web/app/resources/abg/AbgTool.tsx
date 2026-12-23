"use client";

import { useId, useRef, useState } from "react";
import {
  LABEL_TEXT,
  PRACTICE_LABELS,
  abgInputProblems,
  formatPressure,
  fromMmHg,
  interpretAbg,
  makeAbgCase,
  parseNumberField,
  toMmHg,
  type AbgCase,
  type AbgInput,
  type AbgInterpretation,
  type AbgLabel,
  type PressureUnit,
} from "@/lib/tools/abg";

type Mode = "practise" | "interpret";

/** The worked steps, as a numbered list. */
function Steps({ result }: { result: AbgInterpretation }) {
  return (
    <ol className="abg-steps">
      {result.steps.map((s, i) => (
        <li key={i}>
          <strong>{s.title}.</strong> {s.text}
        </li>
      ))}
    </ol>
  );
}

function UnitChoice({ unit, onChange }: { unit: PressureUnit; onChange: (u: PressureUnit) => void }) {
  return (
    <fieldset className="abg-units">
      <legend>Pressures in</legend>
      <div className="row">
        {(["kPa", "mmHg"] as const).map((u) => (
          <label key={u} className="row">
            <input type="radio" name="abg-unit" value={u} checked={unit === u} onChange={() => onChange(u)} />
            <span>{u}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function GasTable({ input, unit }: { input: AbgInput; unit: PressureUnit }) {
  const rows: [string, string][] = [
    ["pH", input.pH.toFixed(2)],
    ["PaCO2", formatPressure(input.paco2, unit)],
    ["HCO3", `${input.hco3.toFixed(1)} mmol/L`],
  ];
  if (input.na !== undefined) rows.push(["Na", `${input.na} mmol/L`]);
  if (input.cl !== undefined) rows.push(["Cl", `${input.cl} mmol/L`]);
  return (
    <table className="abg-table">
      <tbody>
        {rows.map(([name, value]) => (
          <tr key={name}>
            <th scope="row">{name}</th>
            <td>{value}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Practise({ unit }: { unit: PressureUnit }) {
  const [current, setCurrent] = useState<AbgCase | null>(null);
  const [chosen, setChosen] = useState<AbgLabel | null>(null);
  const [checked, setChecked] = useState(false);
  const [score, setScore] = useState({ right: 0, done: 0 });
  const feedback = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const id = useId();

  function next() {
    setCurrent(makeAbgCase(Math.floor(Math.random() * 2 ** 31), unit));
    setChosen(null);
    setChecked(false);
    requestAnimationFrame(() => heading.current?.focus());
  }

  function check() {
    if (!current || !chosen) return;
    setChecked(true);
    setScore((s) => ({ right: s.right + (chosen === current.answer ? 1 : 0), done: s.done + 1 }));
    requestAnimationFrame(() => feedback.current?.focus());
  }

  if (!current) {
    return (
      <div className="stack">
        <p>You&apos;ll see a short scenario and a gas. Choose what it shows, then see it worked through step by step.</p>
        <p>
          <button type="button" className="button button-large" onClick={next}>
            Start practising
          </button>
        </p>
      </div>
    );
  }

  const right = chosen === current.answer;
  return (
    <div className="stack">
      <p className="small muted" aria-live="polite">
        {score.done > 0 ? `${score.right} of ${score.done} right so far` : ""}
      </p>
      <h3 ref={heading} tabIndex={-1}>
        Case
      </h3>
      <p>{current.scenario}</p>
      <GasTable input={current.input} unit={unit} />
      <fieldset disabled={checked}>
        <legend>What does this gas show?</legend>
        <div className="stack abg-choices">
          {PRACTICE_LABELS.map((label) => (
            <label key={label} className="row">
              <input
                type="radio"
                name={`${id}-answer`}
                value={label}
                checked={chosen === label}
                onChange={() => setChosen(label)}
              />
              <span>{LABEL_TEXT[label]}</span>
            </label>
          ))}
        </div>
      </fieldset>
      {!checked ? (
        <p>
          <button type="button" className="button" onClick={check} disabled={!chosen}>
            Check my answer
          </button>
        </p>
      ) : (
        <div className="stack">
          <div ref={feedback} tabIndex={-1} className={`notice ${right ? "notice-correct" : "notice-error"}`}>
            <p>
              <strong>{right ? "Right." : "Not quite."}</strong> {right ? "" : `It's: ${LABEL_TEXT[current.answer]}.`}
            </p>
          </div>
          <Steps result={interpretAbg(current.input, unit)} />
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

const FIELDS = [
  { name: "pH", label: "pH", required: true, hint: "e.g. 7.32" },
  { name: "paco2", label: "PaCO2", required: true, pressure: true },
  { name: "hco3", label: "Bicarbonate (HCO3, mmol/L)", required: true, hint: "e.g. 18" },
  { name: "pao2", label: "PaO2", pressure: true },
  { name: "fio2", label: "Inspired oxygen (FiO2, %)", hint: "21 on air" },
  { name: "na", label: "Sodium (Na, mmol/L)" },
  { name: "cl", label: "Chloride (Cl, mmol/L)" },
  { name: "albumin", label: "Albumin (g/L)" },
] as const;

type FieldName = (typeof FIELDS)[number]["name"];

function Interpret({ unit }: { unit: PressureUnit }) {
  const id = useId();
  const [values, setValues] = useState<Record<FieldName, string>>({
    pH: "",
    paco2: "",
    hco3: "",
    pao2: "",
    fio2: "",
    na: "",
    cl: "",
    albumin: "",
  });
  const [result, setResult] = useState<{ result: AbgInterpretation } | { problems: string[] } | null>(null);
  const out = useRef<HTMLDivElement>(null);
  const [shownUnit, setShownUnit] = useState(unit);

  // Keep typed pressures meaning the same thing when the unit changes.
  if (shownUnit !== unit) {
    setShownUnit(unit);
    setValues((v) => {
      const convert = (raw: string) => {
        const n = parseNumberField(raw);
        if (n === undefined || Number.isNaN(n)) return raw;
        const converted = fromMmHg(toMmHg(n, shownUnit), unit);
        return unit === "kPa" ? converted.toFixed(1) : String(Math.round(converted));
      };
      return { ...v, paco2: convert(v.paco2), pao2: convert(v.pao2) };
    });
    setResult(null);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const n = Object.fromEntries(FIELDS.map((f) => [f.name, parseNumberField(values[f.name])])) as Record<
      FieldName,
      number | undefined
    >;
    const problems: string[] = [];
    for (const f of FIELDS) {
      if ("required" in f && f.required && n[f.name] === undefined) problems.push(`Enter the ${f.label.split(" (")[0]}.`);
      if (Number.isNaN(n[f.name])) problems.push(`The ${f.label.split(" (")[0]} isn't a number.`);
    }
    if (problems.length === 0) {
      const input: AbgInput = {
        pH: n.pH!,
        paco2: toMmHg(n.paco2!, unit),
        hco3: n.hco3!,
        pao2: n.pao2 === undefined ? undefined : toMmHg(n.pao2, unit),
        fio2: n.fio2 === undefined ? undefined : n.fio2 / 100,
        na: n.na,
        cl: n.cl,
        albumin: n.albumin,
      };
      problems.push(...abgInputProblems(input));
      if (problems.length === 0) {
        setResult({ result: interpretAbg(input, unit) });
        requestAnimationFrame(() => out.current?.focus());
        return;
      }
    }
    setResult({ problems });
    requestAnimationFrame(() => out.current?.focus());
  }

  const field = (f: (typeof FIELDS)[number]) => (
    <label key={f.name} className="field" htmlFor={`${id}-${f.name}`}>
      <span>
        {f.label}
        {"pressure" in f ? ` (${unit})` : ""}
        {"required" in f ? "" : <span className="muted small"> (optional)</span>}
      </span>
      <input
        id={`${id}-${f.name}`}
        inputMode="decimal"
        autoComplete="off"
        value={values[f.name]}
        placeholder={"hint" in f ? f.hint : f.name === "paco2" ? (unit === "kPa" ? "e.g. 4.1" : "e.g. 31") : undefined}
        onChange={(e) => setValues((v) => ({ ...v, [f.name]: e.target.value }))}
      />
    </label>
  );

  return (
    <form className="stack" onSubmit={submit} noValidate>
      <div className="abg-fields">{FIELDS.slice(0, 3).map(field)}</div>
      <details className="details">
        <summary>Oxygen and anion gap (optional)</summary>
        <div className="abg-fields">{FIELDS.slice(3).map(field)}</div>
      </details>
      <p>
        <button type="submit" className="button">
          Interpret
        </button>
      </p>
      <div ref={out} tabIndex={-1} aria-live="polite">
        {result && "problems" in result && (
          <div className="notice notice-error">
            <ul>
              {result.problems.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          </div>
        )}
        {result && "result" in result && (
          <div className="stack">
            <p className="notice">
              <strong>{LABEL_TEXT[result.result.label]}.</strong>
            </p>
            <Steps result={result.result} />
          </div>
        )}
      </div>
    </form>
  );
}

/** The ABG tool (43.1): practise on made-up gases, or have one you type in worked through. */
export function AbgTool() {
  const [mode, setMode] = useState<Mode>("practise");
  const [unit, setUnit] = useState<PressureUnit>("kPa");
  return (
    <div className="stack">
      <div className="row abg-modes" role="group" aria-label="What to do">
        {(
          [
            ["practise", "Practise"],
            ["interpret", "Interpret a gas"],
          ] as const
        ).map(([m, label]) => (
          <button
            key={m}
            type="button"
            className={`button${mode === m ? "" : " button-secondary"}`}
            aria-pressed={mode === m}
            onClick={() => setMode(m)}
          >
            {label}
          </button>
        ))}
      </div>
      <UnitChoice unit={unit} onChange={setUnit} />
      {/* Both stay mounted, so switching keeps the score and what was typed. */}
      <section aria-label="Practise" hidden={mode !== "practise"}>
        <Practise unit={unit} />
      </section>
      <section aria-label="Interpret a gas" hidden={mode !== "interpret"}>
        <Interpret unit={unit} />
      </section>
    </div>
  );
}
