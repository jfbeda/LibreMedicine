"use client";

import { useEffect, useRef } from "react";
import { DONATE_URL, MILESTONE_MESSAGE, milestoneHeading } from "@/lib/donate/milestone";

/**
 * The thank-you at every 100 answers (27.1). A native modal <dialog>: the browser traps
 * focus inside it and closes it on Escape. Focus goes back to wherever it was before.
 */
export function DonateDialog({ count, onClose }: { count: number; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const before = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (!dialog.open) dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
      before?.focus();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      className="donate-dialog"
      aria-labelledby="donate-heading"
      aria-describedby="donate-message"
      onClose={onClose}
    >
      <div className="stack">
        <h2 id="donate-heading">
          <span aria-hidden="true">🎉 </span>
          {milestoneHeading(count)}
        </h2>
        <p id="donate-message">{MILESTONE_MESSAGE}</p>
        <div className="row">
          <a className="button" href={DONATE_URL} target="_blank" rel="noopener noreferrer">
            Buy me a coffee<span className="visually-hidden"> (opens in a new tab)</span>
          </a>
          <button type="button" className="button button-secondary" onClick={() => ref.current?.close()} autoFocus>
            Maybe later
          </button>
        </div>
      </div>
    </dialog>
  );
}
