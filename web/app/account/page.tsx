import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ContactLink } from "@/components/ContactLink";
import { UsernamePrompt } from "@/components/UsernamePrompt";
import { getCurrentUser, getMyDisplayName } from "@/lib/auth/user";
import { KeyboardShortcuts } from "./KeyboardShortcuts";
import { UsernameForm } from "./UsernameForm";
import { FollowButton } from "@/app/tags/FollowButton";
import { getMyFollows } from "@/lib/questions/follows";
import { tagLabel } from "@/lib/questions/tags";

export const metadata: Metadata = { title: "Account · LibreMedicine" };

async function Account() {
  const user = await getCurrentUser();
  if (!user) return <p className="notice">Please log in to see your account.</p>;
  const [follows, username] = await Promise.all([getMyFollows(), getMyDisplayName()]);
  return (
    <div className="stack">
      {user.email && (
        <p className="muted">
          Signed in as {user.email} (never shown publicly). See our <Link href="/privacy">privacy notice</Link>.
        </p>
      )}
      <UsernamePrompt username={username} onAccountPage />
      <UsernameForm current={username} />

      {follows.available && (
        <section aria-labelledby="your-tags" className="stack">
          <h2 id="your-tags">Your tags</h2>
          {follows.tags.length === 0 ? (
            <p className="muted">
              You don&apos;t follow any tags yet. Follow tags from the <Link href="/tags">Tags page</Link> to see them
              first when you practise.
            </p>
          ) : (
            <>
              <p className="muted small">Shown first, and ticked, when you practise. Only you can see them.</p>
              <ul className="your-tags">
                {follows.tags.map((tag) => (
                  <li key={tag} className="row spread">
                    <Link href={`/topics/${tag}`}>{tagLabel(tag)}</Link>
                    <FollowButton tag={tag} initial />
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      )}

      <KeyboardShortcuts />

      <section aria-labelledby="delete-account" className="stack">
        <h2 id="delete-account">Delete my account</h2>
        <p>
          To delete your account, email <ContactLink subject="Please delete my LibreMedicine account" /> from the
          address you signed up with ({user.email ?? "your account email"}). We&apos;ll reply within one month.
        </p>
        <ul>
          <li>
            <strong>Removed:</strong> your login, email, username, answers, ratings, &ldquo;how hard&rdquo; votes, the
            tags you follow, error reports and feedback you sent.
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
