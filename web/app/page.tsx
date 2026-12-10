import Link from "next/link";
import { Suspense } from "react";
import { loginModeHref } from "@/lib/auth/login-mode";
import { getCurrentUser, START_PATH } from "@/lib/auth/user";
import { isAdminConfigured } from "@/lib/supabase/admin";

const steps = [
  { title: "Write", text: "Add a question on a topic you know well." },
  { title: "Answer", text: "Practise by topic, with every option explained." },
  { title: "Rate", text: "Your answers and ratings lift the best questions." },
  { title: "Improve", text: "Fix a mistake so the next person gets it right." },
];

/**
 * The main button: "Start questions" when signed in; otherwise "Get started" and "Try 10 questions".
 * Reads the session, so it streams in behind Suspense and the rest of the page stays static.
 */
async function HomeAction() {
  const user = await getCurrentUser();
  return user ? (
    <Link href={START_PATH} className="button button-large">
      Start questions
    </Link>
  ) : (
    <>
      <Link href={loginModeHref("signup")} className="button button-large">
        Get started, it&apos;s free
      </Link>
      {/* 26.2: nothing is saved, so no account is needed. */}
      <Link href="/try" className="button button-large button-secondary">
        Try 10 questions without signing up
      </Link>
    </>
  );
}

/**
 * A decorative sketch of a question card for wide screens: grey bars stand in for text,
 * so it never shows medical content. Hidden from screen readers and on phones.
 */
function QuestionSketch() {
  const options = [
    { letter: "A", width: "62%" },
    { letter: "B", width: "48%", correct: true },
    { letter: "C", width: "70%" },
    { letter: "D", width: "40%" },
    { letter: "E", width: "56%" },
  ];
  return (
    <div className="sketch" aria-hidden="true">
      <div className="sketch-card">
        <div className="sketch-head">
          <span className="sketch-pill" />
          <span className="sketch-stars">★★★★☆</span>
        </div>
        <span className="sketch-line" style={{ width: "92%" }} />
        <span className="sketch-line" style={{ width: "84%" }} />
        <span className="sketch-line" style={{ width: "58%" }} />
        <ul className="sketch-options">
          {options.map((o) => (
            <li key={o.letter} className={o.correct ? "sketch-correct" : undefined}>
              <b>{o.letter}</b>
              <span className="sketch-line" style={{ width: o.width }} />
              {o.correct && <i>✓</i>}
            </li>
          ))}
        </ul>
      </div>
      <div className="sketch-card sketch-card-back" />
    </div>
  );
}

export default function Home() {
  return (
    <main className="home">
      <section className="hero" aria-labelledby="home-title">
        <div className="container wide hero-inner">
          <div className="hero-text">
            <h1 id="home-title">
              Medical exam questions, <span className="hero-accent">free for good.</span>
            </h1>
            <p className="lead">
              A free, open-source question bank, written and improved by the people who use it. Starting with the
              UKMLA.
            </p>
            <div className="hero-actions">
              <Suspense fallback={<span className="button-placeholder button-placeholder-large" aria-hidden="true" />}>
                <HomeAction />
              </Suspense>
              <Link href="/manifesto" className="button button-secondary button-large">
                Read the manifesto
              </Link>
            </div>
            <ul className="hero-facts">
              <li>Free, no subscription</li>
              {/* 39.13: only true when the service role key is set. */}
              {isAdminConfigured() && <li>No email needed to sign up</li>}
              <li>
                <Link href="/licences">Creative Commons questions, open source code</Link>
              </li>
            </ul>
          </div>
          <QuestionSketch />
        </div>

        <div className="container wide">
          <h2 className="visually-hidden">How it works</h2>
          <ol className="steps">
            {steps.map((step) => (
              <li key={step.title}>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </main>
  );
}
