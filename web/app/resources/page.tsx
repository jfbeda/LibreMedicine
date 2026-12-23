import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RESOURCES, hasResources, isSafeResourceUrl } from "@/lib/resources";

export const metadata: Metadata = {
  title: "Resources · LibreMedicine",
  description: "Free practice websites for skills a question bank can't drill.",
};

/** 41.2: outside practice websites, from lib/resources.ts. Hidden (404) until the list has entries. */
export default function ResourcesPage() {
  const resources = RESOURCES.filter((r) => isSafeResourceUrl(r.url));
  if (!hasResources(resources)) notFound();
  return (
    <main className="container prose">
      <h1>Resources</h1>
      <p>
        Free websites for practising skills that a question bank can&apos;t drill as well. They&apos;re run by other
        people, not LibreMedicine.
      </p>
      {resources.map((r) => (
        <section key={r.url}>
          <h2>{r.topic}</h2>
          <p>
            <a href={r.url} rel="noopener">
              {r.name}
            </a>
            : {r.description}
            {r.note ? ` ${r.note}` : ""}
          </p>
        </section>
      ))}
    </main>
  );
}
