"use client";

import { useState, useTransition } from "react";
import { setSuspended } from "./actions";

/** Suspend or unsuspend one person (task 32.4). Suspending asks for confirmation first. */
export function SuspendButton({ userId, label, suspended }: { userId: string; label: string; suspended: boolean }) {
  const [isSuspended, setIsSuspended] = useState(suspended);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function change() {
    const suspend = !isSuspended;
    if (
      suspend &&
      !window.confirm(
        `Suspend ${label}? They'll still be able to sign in and practise, but not write, edit, rate, report or send feedback.`,
      )
    ) {
      return;
    }
    setMessage(null);
    startTransition(async () => {
      const result = await setSuspended(userId, suspend);
      if (result.ok) {
        setIsSuspended(result.suspended);
        setMessage(result.suspended ? "Suspended" : "Unsuspended");
      } else {
        setMessage(result.error);
      }
    });
  }

  return (
    <span className="row">
      {isSuspended && <strong className="small">Suspended</strong>}
      <button
        type="button"
        className={isSuspended ? "button button-secondary" : "button button-danger-secondary"}
        disabled={pending}
        onClick={change}
        aria-label={`${isSuspended ? "Unsuspend" : "Suspend"} ${label}`}
      >
        {isSuspended ? "Unsuspend" : "Suspend"}
      </button>
      {message && (
        <span role="status" className="small muted">
          {message}
        </span>
      )}
    </span>
  );
}
