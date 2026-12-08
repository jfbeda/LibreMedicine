"use client";

import Link from "next/link";
import { resumeHref, savedPosition } from "@/lib/practice/saved-session";
import { clearSavedSession, useSavedSession } from "@/lib/practice/saved-session-store";

/**
 * "Resume your session (question 3 of 10)" at the top of the Practise page while a
 * session is saved in this browser (26.4). The form below still starts a new one,
 * which replaces it; "End session" just forgets it.
 */
export function ResumeSession() {
  const saved = useSavedSession();
  if (!saved) return null;
  const { number, total } = savedPosition(saved);
  return (
    <section aria-labelledby="resume-heading" className="notice stack resume-session">
      <h2 id="resume-heading">You have a session in progress</h2>
      <p className="row">
        <Link href={resumeHref(saved)} className="button">
          Resume your session (question {number} of {total})
        </Link>
        <button type="button" className="button button-secondary" onClick={clearSavedSession}>
          End session
        </button>
      </p>
      <p className="small muted">Or start a new session below.</p>
    </section>
  );
}
