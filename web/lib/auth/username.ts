/** Usernames: 2-40 characters of letters, digits, spaces, dots, hyphens and underscores. */
export function parseUsername(input: string): { ok: true; username: string } | { ok: false; error: string } {
  const username = input.trim().replace(/\s+/g, " ");
  if (username.length < 2 || username.length > 40) return { ok: false, error: "Use between 2 and 40 characters." };
  if (!/^[\p{L}\p{N} ._-]+$/u.test(username)) {
    return { ok: false, error: "Use letters, numbers, spaces, dots, hyphens or underscores." };
  }
  if (username.toLowerCase() === "anonymous") return { ok: false, error: "That name is reserved." };
  return { ok: true, username };
}

/** Shown beside the username box on the sign-up form (26.1). */
export const USERNAME_PRIVACY_NOTE =
  "Your email is never shown publicly. Your username is only shown publicly if you write or edit a question and choose to be credited by name. Otherwise nobody sees it. You can change it later on your Account page.";
