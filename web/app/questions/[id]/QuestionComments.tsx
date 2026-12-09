"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { MAX_COMMENT_LENGTH, commentsButtonLabel, type QuestionComment } from "@/lib/comments/comments";
import { addComment, deleteComment, getComments } from "./comment-actions";

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/London",
});

/**
 * The comments board under an answered question (37.3). Shown only after answering, so
 * comments can talk about the answer freely. A button says "Add a comment" when there
 * are none yet and "View comments (n)" otherwise; it opens the board, with the comments
 * oldest first and a box to write one.
 */
export function QuestionComments({ questionId }: { questionId: string }) {
  const [comments, setComments] = useState<QuestionComment[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const boxRef = useRef<HTMLTextAreaElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    let live = true;
    getComments(questionId)
      .then((result) => {
        if (!live) return;
        if (result.ok) setComments(result.comments);
        else setLoadError(result.error);
      })
      .catch(() => live && setLoadError("The comments couldn't be loaded."));
    return () => {
      live = false;
    };
  }, [questionId]);

  // Put focus where the reader will act: the box when there's nothing to read yet, otherwise the heading.
  useEffect(() => {
    if (!open) return;
    if (comments?.length) headingRef.current?.focus();
    else boxRef.current?.focus();
    // Only when the board opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  async function reload() {
    const result = await getComments(questionId);
    if (result.ok) setComments(result.comments);
  }

  if (loadError !== null) return loadError ? <p className="muted small">{loadError}</p> : null;
  if (comments === null) return null;

  if (!open) {
    return (
      <p>
        <button type="button" className="button button-secondary" onClick={() => setOpen(true)}>
          {commentsButtonLabel(comments.length)}
        </button>
      </p>
    );
  }

  return (
    <section className="card stack comments" aria-labelledby={`comments-${questionId}`}>
      <h2 id={`comments-${questionId}`} ref={headingRef} tabIndex={-1}>
        Comments
      </h2>

      {comments.length === 0 ? (
        <p className="muted">No comments yet. Start the discussion.</p>
      ) : (
        <ol className="comment-list">
          {comments.map((c) => (
            <li key={c.id} className="comment">
              <p className="small muted">
                <strong>{c.authorName}</strong>
                {c.mine && " (you)"} · <time dateTime={c.createdAt}>{dateFormat.format(new Date(c.createdAt))}</time>
                {c.canDelete && (
                  <>
                    {" · "}
                    <button
                      type="button"
                      className="link-button"
                      disabled={pending}
                      onClick={() => {
                        if (!window.confirm("Delete this comment?")) return;
                        setError(null);
                        startTransition(async () => {
                          const result = await deleteComment(c.id);
                          if (result.ok) await reload();
                          else setError(result.error);
                        });
                      }}
                    >
                      Delete
                    </button>
                  </>
                )}
              </p>
              <p className="comment-body">{c.body}</p>
            </li>
          ))}
        </ol>
      )}

      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          setError(null);
          startTransition(async () => {
            const result = await addComment(questionId, text);
            if (result.ok) {
              setText("");
              await reload();
            } else setError(result.error);
          });
        }}
      >
        <label className="field">
          <span>Your comment</span>
          <textarea
            ref={boxRef}
            rows={3}
            maxLength={MAX_COMMENT_LENGTH}
            value={text}
            onChange={(e) => setText(e.target.value)}
            disabled={pending}
            required
          />
        </label>
        <p className="muted small">
          Shown with your username to everyone signed in. Keep it kind and on topic, and never include anything
          that could identify a patient (<Link href="/terms">terms of use</Link>). If the question itself is wrong,
          please edit it or report the error too, so it gets fixed.
        </p>
        {error && (
          <p role="alert" className="notice notice-error">
            {error}
          </p>
        )}
        <div className="row">
          <button type="submit" className="button" disabled={pending}>
            {pending ? "Posting…" : "Post comment"}
          </button>
          <button type="button" className="button button-secondary" onClick={() => setOpen(false)}>
            Hide comments
          </button>
        </div>
      </form>
    </section>
  );
}
