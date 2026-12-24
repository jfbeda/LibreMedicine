"use client";

import { useHideOptions } from "@/lib/questions/options-setting";

/** "Hide the answer options until I click" (53.1), off unless turned on. */
export function HideOptionsSetting() {
  const [hide, setHide] = useHideOptions();
  return (
    <section aria-labelledby="hide-options-title" className="stack">
      <h2 id="hide-options-title">Answer options</h2>
      <label className="row">
        <input type="checkbox" checked={hide} onChange={(e) => setHide(e.target.checked)} />
        <span>
          Hide the answer options until I click <span className="muted small">(remembered on this device)</span>
        </span>
      </label>
      <p className="muted small">
        Each question then shows just the question, with a &ldquo;Show the answer options&rdquo; button, so you can
        think of the answer before seeing the choices. Works in practice and in exam mode.
      </p>
    </section>
  );
}
