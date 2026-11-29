"use client";

import { useShortcutsEnabled } from "@/lib/questions/shortcut-setting";

/** The keyboard shortcuts, explained, with the on/off switch WCAG 2.1.4 asks for (25.4). */
export function KeyboardShortcuts() {
  const [enabled, setEnabled] = useShortcutsEnabled();
  return (
    <section aria-labelledby="keyboard-shortcuts-title" id="keyboard-shortcuts" className="stack">
      <h2 id="keyboard-shortcuts-title">Keyboard shortcuts</h2>
      <p className="muted small">When answering a question:</p>
      <dl className="shortcut-list">
        <dt>
          <kbd>A</kbd> to <kbd>E</kbd>
        </dt>
        <dd>Choose that answer</dd>
        <dt>
          <kbd>Enter</kbd> or <kbd>Space</kbd>
        </dt>
        <dd>Submit your answer; once the answer is shown, go to the next question</dd>
      </dl>
      <p className="muted small">
        They don&apos;t work while you&apos;re typing in a box, or with Ctrl, Cmd or Alt held down.
      </p>
      <label className="row">
        <input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} />
        <span>
          Use keyboard shortcuts <span className="muted small">(remembered on this device)</span>
        </span>
      </label>
    </section>
  );
}
