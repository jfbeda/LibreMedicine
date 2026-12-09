import type { Metadata } from "next";
import Link from "next/link";
import { getTagCounts, getTagDescriptions } from "@/lib/questions/data";
import { tagLabel } from "@/lib/questions/tags";
import { TagDirectory } from "./TagDirectory";

export const metadata: Metadata = { title: "Tags · LibreMedicine" };

/** Every tag in the bank with its number of questions, most used first (task 20.2). */
export default async function TagsPage() {
  const [counts, { descriptions }] = await Promise.all([getTagCounts(), getTagDescriptions()]);
  const tags = counts.map((t) => ({ ...t, label: tagLabel(t.tag), description: descriptions[t.tag] }));
  return (
    <main className="container wide">
      <p className="small">
        <Link href="/topics">← Topics</Link>
      </p>
      <h1>Tags</h1>
      <p className="muted reading">
        Writers and editors tag each question, for example with the specialty and the condition. The most used tags
        come first.
      </p>
      <TagDirectory tags={tags} />
    </main>
  );
}
