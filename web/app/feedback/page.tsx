import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getCurrentUser } from "@/lib/auth/user";
import { FeedbackForm } from "./FeedbackForm";

export const metadata: Metadata = { title: "Feedback · LibreMedicine" };

/** Reads the session (to offer a reply address only when logged out), so it renders inside Suspense. */
async function FormForVisitor() {
  const user = await getCurrentUser();
  return <FeedbackForm signedIn={Boolean(user)} />;
}

/** "Feedback" from the footer (26.7): feature requests, problems or anything else. Open to everyone. */
export default function FeedbackPage() {
  return (
    <main className="container narrow">
      <h1>Feedback</h1>
      <p className="muted">
        Ideas for new features, something that isn&apos;t working, or anything else: tell us here. Only the people who
        run LibreMedicine can read it. See our <Link href="/privacy">privacy notice</Link>.
      </p>
      <Suspense fallback={<FeedbackForm signedIn={false} />}>
        <FormForVisitor />
      </Suspense>
    </main>
  );
}
