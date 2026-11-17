import Link from "next/link";
import { Suspense } from "react";
import { getCurrentUser, START_PATH } from "@/lib/auth/user";
import { DISCLAIMER } from "@/lib/disclaimer";

const steps = [
  { title: "Write", text: "Anyone can add a question on a topic they know well. It goes straight into the bank." },
  { title: "Answer", text: "Practise by topic and learn from a full explanation of every option." },
  {
    title: "Rate",
    text: "Your answers and ratings measure difficulty, so the best questions rise and weak ones sink.",
  },
  {
    title: "Improve",
    text: "Spot a mistake? Fix it yourself or report it, so the next person gets a better question.",
  },
];

/**
 * The main button: "Start questions" when signed in, "Log in or sign up" otherwise.
 * Reads the session, so it streams in behind Suspense and the rest of the page stays static.
 */
async function HomeAction() {
  const user = await getCurrentUser();
  return user ? (
    <Link href={START_PATH} className="button button-large">
      Start questions
    </Link>
  ) : (
    <Link href="/login" className="button">
      Log in or sign up
    </Link>
  );
}

export default function Home() {
  return (
    <main className="container wide">
      <section className="hero">
        <h1>Free, open medical exam questions, written and checked by the people who use them.</h1>
        <p className="lead muted">
          LibreMedicine is a community-built question bank, starting with the UKMLA. Every question is openly licensed,
          so it stays free for good.
        </p>
        <div className="row">
          <Suspense fallback={<span className="button-placeholder" aria-hidden="true" />}>
            <HomeAction />
          </Suspense>
          <Link href="/manifesto">Read the manifesto →</Link>
        </div>
        <p className="small muted disclaimer">{DISCLAIMER}</p>
      </section>

      <section aria-labelledby="how-it-works">
        <h2 id="how-it-works">How it works</h2>
        <ol className="steps">
          {steps.map((step) => (
            <li key={step.title} className="card">
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </li>
          ))}
        </ol>
      </section>
    </main>
  );
}
