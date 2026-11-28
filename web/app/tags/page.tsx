import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getTagCounts, getTagDescriptions } from "@/lib/questions/data";
import { getMyFollows } from "@/lib/questions/follows";
import { tagLabel } from "@/lib/questions/tags";
import { TagDirectory } from "./TagDirectory";

export const metadata: Metadata = { title: "Tags · LibreMedicine" };

type Row = { tag: string; label: string; count: number; description?: string };

/** The list with Follow toggles (20.8). Reads the session, so it renders inside Suspense. */
async function DirectoryWithFollows({ tags }: { tags: Row[] }) {
  const { available, tags: follows } = await getMyFollows();
  return <TagDirectory tags={tags} follows={available ? follows : undefined} />;
}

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
        come first. Follow a tag to see it first when you practise.
      </p>
      <Suspense fallback={<TagDirectory tags={tags} />}>
        <DirectoryWithFollows tags={tags} />
      </Suspense>
    </main>
  );
}
