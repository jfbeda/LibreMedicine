/**
 * Is the site running inside the LibreMedicine phone app (28.1)? The app shell in
 * `mobile/` adds "LibreMedicineApp/android" or "LibreMedicineApp/ios" to its web view's
 * user agent (see mobile/capacitor.config.ts). Pure, so it's tested without a browser;
 * the React hook and the native-plugin helper are in native-client.ts.
 */
export type AppPlatform = "android" | "ios";

export const APP_USER_AGENT = "LibreMedicineApp";

export function appUserAgent(platform: AppPlatform): string {
  return `${APP_USER_AGENT}/${platform}`;
}

export function appPlatform(userAgent: string | null | undefined): AppPlatform | null {
  const match = /(?:^|\s)LibreMedicineApp\/(android|ios)(?:\s|$)/.exec(userAgent ?? "");
  return match ? (match[1] as AppPlatform) : null;
}
