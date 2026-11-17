import { readFile } from "node:fs/promises";
import path from "node:path";

/**
 * Reads a Markdown file from web/content/ (our own files in the repo).
 * Cached, so it is read once at build time and the page prerenders as static HTML.
 */
export async function readContent(name: "manifesto"): Promise<string> {
  "use cache";
  return readFile(path.join(process.cwd(), "content", `${name}.md`), "utf8");
}
