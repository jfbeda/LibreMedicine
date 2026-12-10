import type { Metadata } from "next";
import Link from "next/link";
import { ContactLink } from "@/components/ContactLink";
import { googleLoginEnabled } from "@/lib/auth/google";

export const metadata: Metadata = {
  title: "Privacy · LibreMedicine",
  description: "What LibreMedicine stores about you, why, and how to have it deleted.",
};

export default function PrivacyPage() {
  // Google sign-in is only mentioned when it's offered (task 21.4).
  const google = googleLoginEnabled();
  return (
    <main className="container prose">
      <h1>Privacy</h1>
      <p className="muted">Last updated: 10 December 2026. LibreMedicine is in an early beta.</p>

      <p>
        This page explains, in plain English, what LibreMedicine stores about you, why, and what you can ask us to do
        with it. If anything is unclear, contact <ContactLink subject="Privacy question" />.
      </p>

      <h2>What we store</h2>
      <ul>
        <li>
          <strong>Your account:</strong> your email address
          {google && <> (and, if you use &ldquo;Continue with Google&rdquo;, the name Google shares)</>}, a username if
          you set one, your role on the site, and whether an admin has suspended the account. An email is optional:
          an account made without one is given a random placeholder address that can&apos;t receive mail, so it can
          sign in with its username; you can add a real email later on the Account page.
        </li>
        <li>
          <strong>If you sign up without an email:</strong> a scrambled form of your network (IP) address, which
          can&apos;t be turned back into the address, kept for one day to limit how many such accounts can be made
          each hour.
        </li>
        <li>
          <strong>How you practise:</strong> the answers you give, the ratings you choose to give, and when (and any
          &ldquo;how hard was this?&rdquo; votes given before December 2026, when we stopped asking).
        </li>
        <li>
          <strong>What you contribute:</strong> questions you write, edits you make, images you upload, comments you
          post on questions, error reports you send, and edits you flag as vandalism. Before an image is uploaded, your browser removes its hidden data, such as where and when a
          photo was taken and on what device. When an image is replaced or removed, its file is deleted.
        </li>
        <li>
          <strong>Feedback you send</strong> from the <Link href="/feedback">Feedback</Link> page: what you wrote and
          when, linked to your account if you&apos;re signed in, or the reply address you chose to give if you&apos;re
          not.
        </li>
      </ul>
      <p>
        We don&apos;t use advertising, analytics or tracking tools. The only cookies are the ones needed to keep you
        logged in. Your browser also keeps a few small settings on your own device, which are never sent to us: a
        practice session in progress (and, in incognito mode, its answers, so the results can be shown), an exam in progress and its results (so a refresh doesn&apos;t lose them), whether keyboard shortcuts are on, which &ldquo;thank you&rdquo; messages
        you&apos;ve already seen, and, in the phone app, your daily reminder time and a set of questions saved for offline practice. Answers you give
        offline wait on your phone until the app is next online, then are saved to your account like any other answer.
      </p>

      <h2>Why</h2>
      <ul>
        <li>To let you log in and keep your progress.</li>
        <li>To measure how hard each question is and rank the best ones, using everyone&apos;s answers and ratings.</li>
        <li>To credit contributors, keep a history of changes, and deal with errors and misuse.</li>
      </ul>

      <h2>What&apos;s public and what isn&apos;t</h2>
      <ul>
        <li>
          <strong>Public:</strong> questions (with the username of the writer, or &ldquo;Anonymous&rdquo; if they chose
          that), uploaded images, the edit history of each question (shown with usernames, or &ldquo;A user&rdquo;), and
          totals such as how many people answered a question or its average rating. Questions are released under{" "}
          <Link href="/licences">CC BY-SA 4.0</Link>, so anyone may copy them.
        </li>
        <li>
          <strong>Seen by everyone signed in:</strong> comments you post on questions, with your username (or
          &ldquo;A user&rdquo;) and when you posted them.
        </li>
        <li>
          <strong>Never public:</strong> your email address, your individual answers, ratings and votes, and the error
          reports, vandalism flags and feedback you send (only site admins see those; for a flag, only how many people
          flagged the edit, not who).
        </li>
      </ul>

      <h2>Who else handles it</h2>
      <ul>
        <li>
          <strong>Supabase</strong> stores the database, handles logins and stores uploaded images.
        </li>
        <li>
          <strong>An email service</strong> sends sign-up and login emails.
        </li>
        {google && (
          <li>
            <strong>Google</strong>, only if you choose &ldquo;Continue with Google&rdquo;.
          </li>
        )}
        <li>
          <strong>The hosting provider</strong> that serves the website.
        </li>
      </ul>

      <h2>How long we keep it</h2>
      <p>
        We keep your account and practice data while your account exists. Questions and edits you contribute stay in the
        bank, because other people build on them.
      </p>

      <h2>Your choices</h2>
      <ul>
        <li>You can post questions anonymously, and you can change your username on the Account page.</li>
        <li>
          You can delete your account yourself, straight away, from the <Link href="/account">Account</Link> page
          (or ask us to, by contacting <ContactLink subject="Data request" />). Deleting your account removes your
          email, username, answers, ratings, votes, comments, error reports, vandalism flags and feedback. Questions and edits
          you made stay in the bank but are no longer linked to your account, and where a question you wrote credits
          you by name, the credit becomes &ldquo;Anonymous&rdquo;.
        </li>
        <li>
          You can download a copy of your data yourself from the <Link href="/account">Account</Link> page
          (&ldquo;Download my data&rdquo;), or ask us for one by contacting <ContactLink subject="Data request" />.
        </li>
        <li>We&apos;ll reply within one month.</li>
      </ul>

      <h2>Changes</h2>
      <p>If this page changes in a way that matters, we&apos;ll say so on the site.</p>
    </main>
  );
}
