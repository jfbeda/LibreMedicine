import type { Metadata } from "next";
import Markdown from "react-markdown";
import { readContent } from "@/lib/content";

export const metadata: Metadata = {
  title: "Manifesto · LibreMedicine",
  description: "Why LibreMedicine is a free, open, community-built question bank.",
};

export default async function ManifestoPage() {
  const markdown = await readContent("manifesto");

  return (
    <main className="container prose">
      <Markdown>{markdown}</Markdown>
    </main>
  );
}
