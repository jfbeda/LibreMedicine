import type { Metadata } from "next";
import Link from "next/link";
import { getTagCounts, getTagDescriptions } from "@/lib/questions/data";
import { tagLabel } from "@/lib/questions/tags";
import { TagDirectory } from "./TagDirectory";

export const metadata: Metadata = { title: "Tags · LibreMedicine" };

/**
 * Every tag in the bank with its number of questions, most used first (task 20.2). The one
 * tags page since 52.1, when the Topics page (the most used tags only) was folded in here.
 */
export default async function TagsPage() {
  const [counts, { descriptions }] = await Promise.all([getTagCounts(), getTagDescriptions()]);
  const tags = counts.map((t) => ({ ...t, label: tagLabel(t.tag), description: descriptions[t.tag] }));
  return (
    <main className="container wide">
      <h1>Tags</h1>
      <p className="muted reading">
        Writers and editors tag each question, for example with the specialty and the condition. The most used tags
        come first. Or see <Link href="/questions">every question, most answered first</Link>.
      </p>
      <TagDirectory tags={tags} />
    </main>
  );
}
