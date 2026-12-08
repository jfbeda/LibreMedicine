import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { CapacitorConfig } from "@capacitor/cli";
import { siteScript, siteUrl } from "./site-url.cjs";

/**
 * The LibreMedicine app shell (29.1; plan in docs/MOBILE-PLAN.md). The app shows the
 * live website full-screen; `www/` holds only what ships inside the app (the offline
 * screen). Change the address with LM_SITE_URL (see site-url.cjs), then `npx cap sync`.
 */
const site = siteUrl(process.env.LM_SITE_URL);

// The offline screen's "Try again" needs the address (29.2). Every `cap` command reads
// this file, so writing it here keeps www/site.js in step with LM_SITE_URL; it's only
// rewritten when the address changes. Not in git (see .gitignore).
const siteJs = join(__dirname, "www", "site.js");
let current = "";
try {
  current = readFileSync(siteJs, "utf8");
} catch {
  // not written yet
}
if (current !== siteScript(site.url)) writeFileSync(siteJs, siteScript(site.url));

const config: CapacitorConfig = {
  // The store id: it can't change once the app is published (log in DECISIONS.md, 29.1).
  appId: "org.libremedicine.app",
  appName: "LibreMedicine",
  webDir: "www",
  server: {
    url: site.url,
    // Plain http only for local development addresses; the live site is https.
    cleartext: site.cleartext,
    // Only the site's own pages open inside the app. Links to anywhere else (references,
    // GitHub, the donation page) open in the phone's browser, which is Capacitor's
    // behaviour for addresses outside the app's own.
    allowNavigation: [],
    // Shown when the site can't be loaded: no signal, or the site is down (29.2).
    errorPath: "offline.html",
  },
  // The website reads these to know it's inside the app (web/lib/app/native.ts, 28.1).
  android: {
    appendUserAgent: "LibreMedicineApp/android",
  },
  ios: {
    appendUserAgent: "LibreMedicineApp/ios",
  },
};

export default config;
