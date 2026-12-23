"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteDraft } from "@/app/submit/draft-actions";

/** "Delete draft" on My questions (41.7), asking first, since a deleted draft can't be brought back. */
export function DeleteDraftButton({ draftId, title }: { draftId: string; title: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [failed, setFailed] = useState(false);
  return (
    <>
      <button
        type="button"
        className="link-button"
        disabled={pending}
        aria-label={`Delete draft: ${title}`}
        onClick={() => {
          if (!window.confirm("Delete this draft? It can't be brought back.")) return;
          startTransition(async () => {
            const { ok } = await deleteDraft(draftId);
            setFailed(!ok);
            if (ok) router.refresh();
          });
        }}
      >
        {pending ? "Deleting…" : "Delete"}
      </button>
      {failed && (
        <span role="alert" className="field-error">
          {" "}
          Couldn&apos;t delete it. Please try again.
        </span>
      )}
    </>
  );
}
