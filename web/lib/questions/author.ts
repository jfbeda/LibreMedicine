import { ANONYMOUS } from "@/lib/submissions/build";

/**
 * The name to show in "Question by …" (task 24.2): the question's `author` (a username,
 * or "Anonymous"). Anything that looks like an email address, or is empty, is shown as
 * "Anonymous" instead, so an email can never appear, even if someone typed one as their
 * username or into a question file.
 */
export function authorName(author: string | undefined | null): string {
  const name = (author ?? "").trim();
  if (!name || name.includes("@")) return ANONYMOUS;
  return name;
}
