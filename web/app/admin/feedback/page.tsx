import type { Metadata } from "next";
import { Suspense } from "react";
import { getMyRole } from "@/lib/auth/user";
import { feedbackKindLabel } from "@/lib/feedback/feedback";
import { createClient } from "@/lib/supabase/server";
import { DoneToggle } from "./DoneToggle";

export const metadata: Metadata = { title: "Feedback · Admin · LibreMedicine" };

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/London",
});

/** Feedback from the Feedback page, newest first (26.7). Admins only; the database enforces it too. */
async function FeedbackList() {
  if ((await getMyRole()) !== "admin") return <p className="notice">This page is for admins.</p>;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("feedback")
    .select("id, kind, message, reply_email, user_id, done, created_at")
    .order("created_at", { ascending: false })
    .limit(500);
  if (error || !data) {
    return (
      <p className="notice">
        Feedback can&apos;t be loaded right now. Migration 0023 may still need running (see BLOCKERS.md).
      </p>
    );
  }
  if (data.length === 0) return <p className="muted">No feedback yet.</p>;

  const open = data.filter((f) => !f.done).length;
  return (
    <div className="stack">
      <p className="muted small">
        {data.length} message{data.length === 1 ? "" : "s"}, {open} not done yet. Signed-in senders can be found on the
        People page; logged-out senders may have left a reply address.
      </p>
      <ul className="feedback-list">
        {data.map((f) => {
          const when = dateFormat.format(new Date(f.created_at));
          return (
            <li key={f.id} className={`feedback-item${f.done ? " feedback-done" : ""}`}>
              <p className="row spread small">
                <span>
                  <strong>{feedbackKindLabel(f.kind)}</strong> · {when} ·{" "}
                  {f.user_id ? "signed in" : f.reply_email ? `reply to ${f.reply_email}` : "logged out, no reply address"}
                </span>
                <DoneToggle id={f.id} done={f.done} label={`${feedbackKindLabel(f.kind)}, ${when}`} />
              </p>
              {/* Plain text only: React escapes it, and line breaks are kept by CSS. */}
              <p className="feedback-message">{f.message}</p>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default function AdminFeedbackPage() {
  return (
    <main className="container">
      <h1>Feedback</h1>
      <Suspense fallback={<p className="muted">Loading…</p>}>
        <FeedbackList />
      </Suspense>
    </main>
  );
}
