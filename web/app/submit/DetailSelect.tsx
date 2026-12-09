"use client";

import { useId, useState } from "react";

const ADD = "__add__";

/**
 * A dropdown for the optional location or exam, with "Add location…" / "Add exam…"
 * at the end (33.12). Choosing it shows a box to type a new one, tidied as it's typed
 * (capitals, as the question rules need). Once a question with it is saved, it's in
 * everyone's dropdown, because the choices come from the bank.
 */
export function DetailSelect({
  label,
  noun,
  hint,
  choices,
  value,
  onChange,
  tidy,
}: {
  /** "Location" or "Exam". */
  label: string;
  /** "location" or "exam", for "Add location…". */
  noun: string;
  /** Under the new-value box, if anything needs saying. */
  hint?: string;
  choices: string[];
  value: string;
  onChange: (value: string) => void;
  tidy: (input: string) => string;
}) {
  const [adding, setAdding] = useState(false);
  const hintId = useId();
  // Keep a question's existing value selectable when editing, even if it's unusual.
  const options = value && !choices.includes(value) && !adding ? [...choices, value] : choices;

  return (
    <div className="stack detail-select">
      <label className="field">
        <span>
          {label} <span className="muted small">(optional)</span>
        </span>
        <select
          value={adding ? ADD : value}
          onChange={(e) => {
            if (e.target.value === ADD) {
              setAdding(true);
              onChange("");
            } else {
              setAdding(false);
              onChange(e.target.value);
            }
          }}
        >
          <option value="">None</option>
          {options.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
          <option value={ADD}>Add {noun}…</option>
        </select>
      </label>
      {adding && (
        <label className="field">
          <span>New {noun}</span>
          <input
            type="text"
            value={value}
            onChange={(e) => onChange(tidy(e.target.value))}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            autoFocus
            aria-describedby={hint ? hintId : undefined}
          />
          {hint && (
            <span id={hintId} className="muted small">
              {hint}
            </span>
          )}
        </label>
      )}
    </div>
  );
}
