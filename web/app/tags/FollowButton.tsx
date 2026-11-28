"use client";

import { useState, useTransition } from "react";
import { tagLabel } from "@/lib/questions/tags";
import { setTagFollow } from "./actions";

/** A Follow / Following toggle for one tag (task 20.8). aria-pressed tells screen readers its state. */
export function FollowButton({ tag, initial }: { tag: string; initial: boolean }) {
  const [following, setFollowing] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  return (
    <span className="follow-button">
      <button
        type="button"
        className={`button ${following ? "" : "button-secondary"}`}
        aria-pressed={following}
        // A fixed name; aria-pressed says whether it's on ("Follow Asthma, toggle button, pressed").
        aria-label={`Follow ${tagLabel(tag)}`}
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            setError(null);
            const result = await setTagFollow(tag, !following);
            if (result.ok) setFollowing(result.following);
            else setError(result.error);
          })
        }
      >
        {following ? (
          <>
            <span aria-hidden="true">✓ </span>Following
          </>
        ) : (
          "Follow"
        )}
      </button>
      {error && (
        <span role="alert" className="small">
          {error}
        </span>
      )}
    </span>
  );
}
