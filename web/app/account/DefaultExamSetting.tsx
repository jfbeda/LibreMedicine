"use client";

import { useState, useTransition } from "react";
import { ANY_EXAM } from "@/lib/questions/details";
import { saveDefaultExam } from "./actions";

/** The exam the Practise page starts on (42.3). Saved with the account, so it applies on every device. */
export function DefaultExamSetting({ initial, exams }: { initial: string; exams: string[] }) {
  const [value, setValue] = useState(initial);
  const [status, setStatus] = useState<{ error?: string; message?: string }>({});
  const [pending, startTransition] = useTransition();

  return (
    <section aria-labelledby="practice-exam" className="stack">
      <h2 id="practice-exam">Exam</h2>
      <label className="field">
        <span>The Practise page starts on</span>
        <select
          value={value}
          disabled={pending}
          onChange={(e) => {
            const next = e.target.value;
            const before = value;
            setValue(next);
            setStatus({});
            startTransition(async () => {
              const result = await saveDefaultExam(next);
              if (result.error) setValue(before);
              setStatus(result);
            });
          }}
        >
          {(exams.includes(initial) || initial === ANY_EXAM ? exams : [...exams, initial]).map((e) => (
            <option key={e} value={e}>
              {e}
            </option>
          ))}
          <option value={ANY_EXAM}>Any exam</option>
        </select>
      </label>
      <p className="muted small">You can still choose another exam each time you practise.</p>
      {status.error && (
        <p role="alert" className="notice notice-error">
          {status.error}
        </p>
      )}
      {status.message && (
        <p role="status" className="muted small">
          {status.message}
        </p>
      )}
    </section>
  );
}
