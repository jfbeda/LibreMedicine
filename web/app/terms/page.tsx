import type { Metadata } from "next";
import Link from "next/link";
import { ContactLink } from "@/components/ContactLink";

export const metadata: Metadata = {
  title: "Terms of use · LibreMedicine",
  description: "The few rules for using LibreMedicine and contributing questions.",
};

// Draft written in task 32.3; the owner is to check it (BLOCKERS.md).
export default function TermsPage() {
  return (
    <main className="container prose">
      <h1>Terms of use</h1>
      <p className="muted">Last updated: 9 December 2026. LibreMedicine is in an early beta.</p>

      <p>
        LibreMedicine is a free, open question bank, written and improved by the people who use it. By creating an
        account or contributing, you agree to these terms. They&apos;re short, and in plain English. If anything is
        unclear, contact <ContactLink subject="Terms question" />.
      </p>

      <h2>A study aid, not clinical advice</h2>
      <p>
        Questions are written and edited by the community and may contain mistakes. Use LibreMedicine to revise, not to
        make decisions about real patients. Always follow current guidelines and senior advice in practice.
      </p>

      <h2>Your contributions</h2>
      <ul>
        <li>
          Questions, explanations and edits you add are released under{" "}
          <Link href="/licences">CC BY-SA 4.0</Link>, so anyone may use, share and adapt them, as long as they give
          credit and share alike. This can&apos;t be undone for anything already published, and your contributions stay
          in the bank if you delete your account.
        </li>
        <li>
          Only add work you have the right to share: your own writing, or material whose licence allows it, with the
          credit it asks for. <strong>Don&apos;t copy or closely paraphrase questions from paid question banks or
          textbooks.</strong>
        </li>
        <li>
          Images must have the credit and licence the upload form asks for. <strong>Never upload an image that could
          identify a patient</strong>, or one you don&apos;t have permission to share.
        </li>
      </ul>

      <h2>What isn&apos;t allowed</h2>
      <ul>
        <li>Abuse, harassment, hate, or sexual content that has no place in medical education.</li>
        <li>Deliberately wrong or misleading questions, vandalising other people&apos;s questions, or spam.</li>
        <li>Personal information about anyone, including patients.</li>
        <li>Trying to break, overload or get around the site&apos;s security, or using several accounts to game ratings or reports.</li>
      </ul>

      <h2>How moderation works</h2>
      <ul>
        <li>
          Every question has &ldquo;Report an error&rdquo;. Reports from three people take a question out of practice
          until it&apos;s fixed.
        </li>
        <li>Every edit is kept in a public history, and anyone signed in can restore an earlier version.</li>
        <li>
          You can delete your own comments on questions. Reviewers and admins can delete any comment that breaks these
          terms; tell us about one on the <Link href="/feedback">Feedback</Link> page.
        </li>
        <li>
          Site admins can delete questions and remove content that breaks these terms, and can suspend or close accounts
          that repeatedly or seriously break them.
        </li>
        <li>
          To report something that needs an admin, such as a copied question or an image that identifies a patient, use
          &ldquo;Report an error&rdquo; on the question or the <Link href="/feedback">Feedback</Link> page.
        </li>
      </ul>

      <h2>Your account</h2>
      <p>
        Keep your password to yourself; you&apos;re responsible for what&apos;s done with your account. You can delete it
        at any time from the <Link href="/account">Account</Link> page. What we store, and what deleting removes, is in
        the <Link href="/privacy">privacy notice</Link>.
      </p>

      <h2>The service</h2>
      <p>
        LibreMedicine is run by volunteers and offered free, as it is. We&apos;ll do our best to keep it running and
        correct, but we can&apos;t promise it will always be available or free of errors.
      </p>

      <h2>Changes</h2>
      <p>If these terms change in a way that matters, we&apos;ll say so on the site.</p>
    </main>
  );
}
