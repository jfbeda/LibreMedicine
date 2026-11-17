/**
 * Returns a safe in-site path to send the user to after login.
 * Only plain relative paths like "/topics" are allowed. Anything that could
 * point to another site ("//evil.com", "/\\evil.com", "https://...") falls back to "/".
 */
export function safeNextPath(next: string | null | undefined): string {
  if (!next || !next.startsWith("/")) return "/";
  if (next.startsWith("//") || next.startsWith("/\\")) return "/";
  if (/[\u0000-\u001f]/.test(next)) return "/";
  return next;
}
