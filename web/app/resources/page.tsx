import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { RESOURCES, hasResources, resourceHref } from "@/lib/resources";

export const metadata: Metadata = {
  title: "Resources · LibreMedicine",
  description: "Free practice tools for skills a question bank can't drill.",
};

/** 41.2, 43.1: LibreMedicine's own practice tools, from lib/resources.ts. Hidden (404) until the list has entries. */
export default function ResourcesPage() {
  if (!hasResources(RESOURCES)) notFound();
  return (
    <main className="container prose">
      <h1>Resources</h1>
      <p>Free tools for practising skills that a question bank can&apos;t drill as well. No account needed.</p>
      {RESOURCES.map((r) => (
        <section key={r.slug}>
          <h2>
            <Link href={resourceHref(r)}>{r.title}</Link>
          </h2>
          <p>{r.description}</p>
        </section>
      ))}
    </main>
  );
}
