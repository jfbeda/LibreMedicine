/**
 * Which address the app loads (29.1). The live site by default; set LM_SITE_URL when
 * running `npx cap sync` to point the app somewhere else, for example a Vercel preview
 * or, for development on your own computer, http://10.0.2.2:3000 (the Android
 * emulator's name for your computer) or http://localhost:3000 (the iOS simulator).
 *
 * Only https is accepted, except for those local development addresses, so a typo can't
 * ship an app that sends logins over plain http. Kept in plain JavaScript (CommonJS) so
 * capacitor.config.ts can load it and `npm test` can test it without a build step.
 */
const DEFAULT_SITE_URL = "https://libremedicine.vercel.app";
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "10.0.2.2"]);

function siteUrl(raw) {
  const value = (raw ?? "").trim() || DEFAULT_SITE_URL;
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`LM_SITE_URL is not a web address: ${value}`);
  }
  const local = LOCAL_HOSTS.has(url.hostname);
  if (url.protocol !== "https:" && !(local && url.protocol === "http:")) {
    throw new Error(`LM_SITE_URL must start with https:// (http:// only for local development): ${value}`);
  }
  if (url.pathname !== "/" || url.search || url.hash || url.username || url.password) {
    throw new Error(`LM_SITE_URL must be just the site's address, like ${DEFAULT_SITE_URL}: ${value}`);
  }
  return { url: url.origin, host: url.host, cleartext: url.protocol === "http:" };
}

/** www/site.js: tells the offline screen (29.2) where "Try again" goes. */
function siteScript(url) {
  return `// Written by capacitor.config.ts from LM_SITE_URL; don't edit.\nwindow.LM_SITE_URL = ${JSON.stringify(url)};\n`;
}

module.exports = { DEFAULT_SITE_URL, siteScript, siteUrl };
