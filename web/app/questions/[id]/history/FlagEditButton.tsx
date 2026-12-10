"use client";

import { useState, useTransition } from "react";
import { flagEdit } from "./actions";

/** "Flag as vandalism" on a version in the history (39.9). Admins see flagged edits on the Moderation page. */
export function FlagEditButton({
  questionId,
  version,
  flagged: initiallyFlagged,
}: {
  questionId: string;
  version: number;
  /** Already flagged by this person. */
  flagged: boolean;
}) {
  const [flagged, setFlagged] = useState(initiallyFlagged);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (flagged) {
    return (
      <span className="small muted" role="status">
        You flagged this edit. An admin will look at it.
      </span>
    );
  }

  return (
    <span className="row small">
      <button
        type="button"
        className="link-button"
        disabled={pending}
        onClick={() => {
          if (!window.confirm("Flag this edit as vandalism? Admins will be asked to check it.")) return;
          setError(null);
          startTransition(async () => {
            const result = await flagEdit(questionId, version);
            if (result.ok) setFlagged(true);
            else setError(result.error);
          });
        }}
      >
        {pending ? "Flagging…" : "Flag as vandalism"}
      </button>
      {error && <span role="alert">{error}</span>}
    </span>
  );
}
