import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ContactLink } from "@/components/ContactLink";
import { getCurrentUser, getMyDisplayName } from "@/lib/auth/user";
import { UsernameForm } from "./UsernameForm";

export const metadata: Metadata = { title: "Account · LibreMedicine" };

async function Account() {
  const user = await getCurrentUser();
  if (!user) return <p className="notice">Please log in to see your account.</p>;
  return (
    <div className="stack">
      {user.email && (
        <p className="muted">
          Signed in as {user.email} (never shown publicly). See our <Link href="/privacy">privacy notice</Link>.
        </p>
      )}
      <UsernameForm current={await getMyDisplayName()} />

      <section aria-labelledby="delete-account" className="stack">
        <h2 id="delete-account">Delete my account</h2>
        <p>
          To delete your account, email <ContactLink subject="Please delete my LibreMedicine account" /> from the
          address you signed up with ({user.email ?? "your account email"}). We&apos;ll reply within one month.
        </p>
        <ul>
          <li>
            <strong>Removed:</strong> your login, email, username, answers, ratings, &ldquo;how hard&rdquo; votes and
            error reports.
          </li>
          <li>
            <strong>Kept:</strong> questions you wrote and edits you made, because others build on them. They&apos;re no
            longer linked to your account, edits show as &ldquo;A user&rdquo;, and questions credited to your username
            are changed to &ldquo;Anonymous&rdquo;.
          </li>
        </ul>
        <p className="small muted">
          More in our <Link href="/privacy">privacy notice</Link>.
        </p>
      </section>
    </div>
  );
}

export default function AccountPage() {
  return (
    <main className="container">
      <h1>Account</h1>
      <Suspense fallback={<p className="muted">Loading…</p>}>
        <Account />
      </Suspense>
    </main>
  );
}
