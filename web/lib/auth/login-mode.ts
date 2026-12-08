import { START_PATH } from "./routes";

/** Which form the login page shows: sign in (the default) or create an account (26.1). */
export type LoginMode = "signin" | "signup";

/** Reads ?mode= from the login page's URL; anything but "signup" means sign in. */
export function parseLoginMode(value: string | undefined): LoginMode {
  return value === "signup" ? "signup" : "signin";
}

/** A link to the login page in the given mode, keeping where to go afterwards. */
export function loginModeHref(mode: LoginMode, next: string = START_PATH): string {
  const params = new URLSearchParams();
  if (mode === "signup") params.set("mode", "signup");
  if (next !== START_PATH) params.set("next", next);
  const query = params.toString();
  return query ? `/login?${query}` : "/login";
}
