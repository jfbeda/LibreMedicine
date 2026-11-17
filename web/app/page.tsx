import Link from "next/link";

const steps = [
  { title: "Submit", text: "Anyone can write a question on a topic they know well." },
  { title: "Review", text: "Clinicians check it against current guidance before it is marked reviewed." },
  { title: "Answer", text: "Practise by topic and learn from a full explanation of every option." },
  { title: "Rate", text: "Your answers and ratings measure difficulty and rank the best questions." },
];

export default function Home() {
  return (
    <main className="container wide">
      <section className="hero">
        <h1>Free, open medical exam questions, written and checked by the people who use them.</h1>
        <p className="lead muted">
          LibreMedicine is a community-built question bank, starting with the UKMLA. Every question is openly
          licensed, so it stays free for good.
        </p>
        <div className="row">
          <Link href="/login" className="button">
            Log in or sign up
          </Link>
          <Link href="/manifesto">Read the manifesto →</Link>
        </div>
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

      <p className="notice notice-info">
        <strong>Early project: </strong>
        the bank is small and its questions are drafts that have not yet been reviewed by a clinician.
      </p>
    </main>
  );
}
