import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ContactLink } from "@/components/ContactLink";
import { UsernamePrompt } from "@/components/UsernamePrompt";
import { getAmISuspended, getCurrentUser, getMyDisplayName } from "@/lib/auth/user";
import { KeyboardShortcuts } from "./KeyboardShortcuts";
import { DeleteAccountForm } from "./DeleteAccountForm";
import { ReminderSetting } from "./ReminderSetting";
import { UsernameForm } from "./UsernameForm";
import { FollowButton } from "@/app/tags/FollowButton";
import { getMyFollows } from "@/lib/questions/follows";
import { tagLabel } from "@/lib/questions/tags";

export const metadata: Metadata = { title: "Account · LibreMedicine" };

async function Account() {
  const user = await getCurrentUser();
  if (!user) return <p className="notice">Please log in to see your account.</p>;
  const [follows, username, suspended] = await Promise.all([getMyFollows(), getMyDisplayName(), getAmISuspended()]);
  return (
    <div className="stack">
      {user.email && (
        <p className="muted">
          Signed in as {user.email} (never shown publicly). See our <Link href="/privacy">privacy notice</Link>.
        </p>
      )}
      {suspended && (
        <div className="notice" role="note">
          <p>
            <strong>Your account is suspended.</strong> You can still sign in and practise, but you can&apos;t write,
            edit, rate or report questions, change your username or send feedback, because an admin found it broke
            the <Link href="/terms">terms of use</Link>.
          </p>
          <p>
            If you think this is a mistake, email <ContactLink subject="My LibreMedicine account was suspended" />.
          </p>
        </div>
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

      <ReminderSetting />
      <KeyboardShortcuts />

      <section aria-labelledby="delete-account" className="stack">
        <h2 id="delete-account">Delete my account</h2>
        <p>This deletes your account straight away. It can&apos;t be undone.</p>
        <ul>
          <li>
            <strong>Removed:</strong> your login, email, username, answers, ratings, &ldquo;how hard&rdquo; votes, the
            tags you follow, error reports and feedback you sent.
          </li>
          <li>
            <strong>Kept:</strong> questions you wrote and edits you made, because others build on them (they&apos;re
            released under CC BY-SA 4.0). They&apos;re no longer linked to your account, edits show as &ldquo;A
            user&rdquo;, and questions that credit you by name are changed to &ldquo;Anonymous&rdquo;.
          </li>
        </ul>
        <DeleteAccountForm />
        <p className="small muted">
          If it doesn&apos;t work, email <ContactLink subject="Please delete my LibreMedicine account" /> from the
          address you signed up with and we&apos;ll do it within one month. More in our{" "}
          <Link href="/privacy">privacy notice</Link>.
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
