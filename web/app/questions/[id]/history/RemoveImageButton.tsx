"use client";

import { useState, useTransition } from "react";
import { removeQuestionImage } from "./actions";

/** Admins: remove the question's image (saves a new version and deletes the file). Asks first. */
export function RemoveImageButton({ questionId }: { questionId: string }) {
  const [confirming, setConfirming] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (message) {
    return (
      <p role="status" className="small">
        {message}
      </p>
    );
  }

  return confirming ? (
    <p className="row">
      <span className="small">Remove the image and delete its file? The text of the question stays.</span>
      <button
        type="button"
        className="button button-secondary"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const result = await removeQuestionImage(questionId);
            setMessage(result.ok ? "The image was removed and its file deleted. Reload to see it." : result.error);
          })
        }
      >
        {pending ? "Removing…" : "Yes, remove it"}
      </button>
      <button type="button" className="button button-secondary" onClick={() => setConfirming(false)}>
        Cancel
      </button>
    </p>
  ) : (
    <p>
      <button type="button" className="button button-secondary" onClick={() => setConfirming(true)}>
        Remove image (admin)
      </button>
    </p>
  );
}
