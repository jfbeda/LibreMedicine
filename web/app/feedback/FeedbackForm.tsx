"use client";

import { useActionState } from "react";
import { FEEDBACK_KINDS, MAX_FEEDBACK_LENGTH } from "@/lib/feedback/feedback";
import { sendFeedback, type FeedbackState } from "./actions";

/** The feedback form (26.7). Logged-out visitors can leave a reply address; signed-in people are linked by account. */
export function FeedbackForm({ signedIn }: { signedIn: boolean }) {
  const [state, action, pending] = useActionState<FeedbackState, FormData>(sendFeedback, {});

  if (state.sent) {
    return (
      <p role="status" className="notice notice-correct">
        <strong>
          <span aria-hidden="true">✓ </span>Thank you.
        </strong>{" "}
        Your feedback has been sent. We read everything, though we can&apos;t always reply.
      </p>
    );
  }

  return (
    <form action={action} className="stack narrow">
      {state.errors && state.errors.length > 0 && (
        <div role="alert" className="notice notice-error">
          <strong>Please check: </strong>
          {state.errors.length === 1 ? (
            state.errors[0]
          ) : (
            <ul>
              {state.errors.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      <fieldset>
        <legend>What is it about?</legend>
        {FEEDBACK_KINDS.map((k, i) => (
          <label key={k.value} className="row">
            <input type="radio" name="kind" value={k.value} defaultChecked={i === 0} required />
            {k.label}
          </label>
        ))}
      </fieldset>

      <label className="field">
        <span>Your feedback</span>
        <textarea name="message" rows={7} maxLength={MAX_FEEDBACK_LENGTH} required aria-describedby="feedback-note" />
      </label>
      <p id="feedback-note" className="muted small">
        Please don&apos;t include patient details. To report a mistake in a question, use &ldquo;Report an error&rdquo;
        on the question itself, so it reaches the right place.
      </p>

      {signedIn ? (
        <p className="muted small">
          You&apos;re signed in, so we can see which account sent this if we need to reply.
        </p>
      ) : (
        <label className="field">
          <span>
            Email for a reply <span className="muted small">(optional)</span>
          </span>
          <input name="replyEmail" type="email" autoComplete="email" maxLength={254} />
        </label>
      )}

      {/* Hidden from people (and screen readers); bots tend to fill it in. */}
      <div className="visually-hidden" aria-hidden="true">
        <label>
          Leave this empty
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <p>
        <button type="submit" className="button" disabled={pending}>
          {pending ? "Sending…" : "Send feedback"}
        </button>
      </p>
    </form>
  );
}
