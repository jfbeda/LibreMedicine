import assert from "node:assert/strict";
import { test } from "node:test";
import siteUrlModule from "../site-url.cjs";

const { DEFAULT_SITE_URL, siteUrl } = siteUrlModule;

test("uses the live site when nothing is set", () => {
  assert.deepEqual(siteUrl(undefined), { url: DEFAULT_SITE_URL, host: "libremedicine.vercel.app", cleartext: false });
  assert.equal(siteUrl("  ").url, DEFAULT_SITE_URL);
});

test("accepts another https address, without a trailing slash", () => {
  assert.deepEqual(siteUrl("https://example.org/"), { url: "https://example.org", host: "example.org", cleartext: false });
});

test("allows plain http only for local development", () => {
  assert.equal(siteUrl("http://10.0.2.2:3000").cleartext, true);
  assert.equal(siteUrl("http://localhost:3000").host, "localhost:3000");
  assert.throws(() => siteUrl("http://example.org"), /must start with https/);
});

test("refuses things that aren't a plain site address", () => {
  assert.throws(() => siteUrl("libremedicine.vercel.app"), /not a web address/);
  assert.throws(() => siteUrl("ftp://example.org"), /https/);
  assert.throws(() => siteUrl("https://example.org/practice"), /just the site's address/);
  assert.throws(() => siteUrl("https://example.org/?x=1"), /just the site's address/);
  assert.throws(() => siteUrl("https://user:pass@example.org"), /just the site's address/);
});

test("writes the offline screen's address as safe JavaScript", () => {
  const { siteScript } = siteUrlModule;
  assert.match(siteScript("https://example.org"), /window\.LM_SITE_URL = "https:\/\/example\.org";/);
  // JSON escaping: a quote can't end the string early.
  assert.match(siteScript('https://a"b'), /"https:\/\/a\\"b"/);
});
