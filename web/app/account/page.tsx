import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ContactLink } from "@/components/ContactLink";
import { UsernamePrompt } from "@/components/UsernamePrompt";
import { isNoEmailAddress, visibleEmail } from "@/lib/auth/no-email";
import { getAmISuspended, getCurrentUser, getMyDefaultExam, getMyDisplayName, getMyWritePrompts } from "@/lib/auth/user";
import { getDetailChoices } from "@/lib/questions/data";
import { DEFAULT_PRACTICE_EXAM, parseExamChoice, practiceExams } from "@/lib/questions/details";
import { isAdminConfigured } from "@/lib/supabase/admin";
import { AddEmailForm } from "./AddEmailForm";
import { KeyboardShortcuts } from "./KeyboardShortcuts";
import { DeleteAccountForm } from "./DeleteAccountForm";
import { ReminderSetting } from "./ReminderSetting";
import { UsernameForm } from "./UsernameForm";
import { WritePromptSetting } from "./WritePromptSetting";
import { DefaultExamSetting } from "./DefaultExamSetting";
import { HideOptionsSetting } from "./HideOptionsSetting";

export const metadata: Metadata = { title: "Account · LibreMedicine" };

async function Account() {
  const user = await getCurrentUser();
  if (!user) return <p className="notice">Please log in to see your account.</p>;
  const [username, suspended, writePrompts, defaultExam, details] = await Promise.all([
    getMyDisplayName(),
    getAmISuspended(),
    getMyWritePrompts(),
    getMyDefaultExam(),
    getDetailChoices(),
  ]);
  const email = visibleEmail(user.email);
  const noEmail = isNoEmailAddress(user.email);
  return (
    <div className="stack">
      {email && (
        <p className="muted">
          Signed in as {email} (never shown publicly). See our <Link href="/privacy">privacy notice</Link>.
        </p>
      )}
      {noEmail && (
        <section aria-labelledby="add-email" className="stack">
          <h2 id="add-email">Add an email</h2>
          <p>
            Your account has no email address{username ? <>, so you sign in with your username, {username}</> : null}.
            Without an email, a forgotten password can&apos;t be reset, and your account and progress would be lost.
            Your email is never shown publicly.
          </p>
          {isAdminConfigured() ? (
            <AddEmailForm />
          ) : (
            <p className="notice">
              Adding an email isn&apos;t available just now. Contact{" "}
              <ContactLink subject="Add an email to my LibreMedicine account" /> and we&apos;ll help.
            </p>
          )}
        </section>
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

      <section aria-labelledby="password" className="stack">
        <h2 id="password">Password</h2>
        <p>
          <Link href="/reset-password">Change your password</Link>
        </p>
      </section>

      {/* Hidden until migration 0030 adds the setting. */}
      {writePrompts !== null && <WritePromptSetting initial={writePrompts} />}
      {/* Hidden until migration 0037 adds the setting (42.3). */}
      {defaultExam !== null && (
        <DefaultExamSetting
          initial={defaultExam.exam ? parseExamChoice(defaultExam.exam) : DEFAULT_PRACTICE_EXAM}
          exams={practiceExams(details)}
        />
      )}
      <HideOptionsSetting />
      <ReminderSetting />
      <KeyboardShortcuts />

      <section aria-labelledby="my-data" className="stack">
        <h2 id="my-data">Your data</h2>
        <p>
          Download a copy of everything we store about your account: your details, answers, ratings, comments, error
          reports, vandalism flags, feedback, and the questions and edits you made. It&apos;s a JSON file, which any
          text editor can open.
        </p>
        <p>
          {/* A plain link, not <Link>: it's a file download, not a page. */}
          <a className="button button-secondary" href="/account/my-data" download>
            Download my data
          </a>
        </p>
      </section>

      <section aria-labelledby="delete-account" className="stack">
        <h2 id="delete-account">Delete my account</h2>
        <p>This deletes your account straight away. It can&apos;t be undone.</p>
        <ul>
          <li>
            <strong>Removed:</strong> your login, email, username, answers, ratings, &ldquo;how hard&rdquo; votes,
            comments, error reports, vandalism flags and feedback you sent.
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
