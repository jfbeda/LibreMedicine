#!/usr/bin/env node
/**
 * Automated accessibility check (task 14.3) using axe-core in headless Chrome.
 *
 * Usage (from web/, after `npm run build`):  npm run a11y
 *
 * - Public pages are fetched from the built app (`next start`), fully rendered.
 * - Signed-in pages can't be fetched without logging in, so their prerendered
 *   versions from .next/ are checked instead (the parts that need a session load later).
 * Each page is checked in light and dark mode (Chrome's preferredColorScheme setting), and
 * on a 390 px phone screen for tap-target size and sideways scrolling (28.3). Exits with
 * code 1 if any serious or critical issue is found. Set CHROME_PATH if Chrome isn't in the default macOS place.
 */
import { spawn, execFile } from "node:child_process";
import { createServer } from "node:http";
import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";

const run = promisify(execFile);
const WEB = path.resolve(import.meta.dirname, "..");
const CHROME = process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
// Override with A11Y_APP_PORT / A11Y_SERVE_PORT to run two checks at once (e.g. from two working copies).
const APP_PORT = Number(process.env.A11Y_APP_PORT ?? 3199);
const SERVE_PORT = Number(process.env.A11Y_SERVE_PORT ?? 3198);
// A11Y_ONLY=/login checks one page; A11Y_PHONE_WIDTH changes the phone pass's width (default 390).
const ONLY = process.env.A11Y_ONLY;
const PHONE_WIDTH = Number(process.env.A11Y_PHONE_WIDTH ?? 390);

const PUBLIC_PAGES = ["/", "/manifesto", "/licences", "/privacy", "/terms", "/login", "/login?mode=signup", "/try", "/feedback", "/goodbye", "/behind-the-scenes", "/support", "/resources", "/resources/abg", "/resources/apgar", "/resources/bishop", "/resources/parity"];
// Files a phone fetches without being signed in (28.2): they must not redirect to /login.
const PUBLIC_FILES = ["/manifest.webmanifest", "/icon-192.png", "/icon-512.png", "/icon-maskable-512.png"];
const PRERENDERED_PAGES = {
  "/practice": "practice.html",
  "/practice/taster": "practice/taster.html",
  "/topics": "topics.html",
  "/tags": "tags.html",
  "/questions": "questions.html",
  "/submit": "submit.html",
  "/progress": "progress.html",
  "/my-questions": "my-questions.html",
};

/**
 * Tag and question pages depend on what's in the bank at build time (the live database
 * can delete or add questions), so pick ones that were actually built: the preferred
 * names if they exist, otherwise the first ones found.
 */
async function builtPages(dir, preferred, count) {
  const appDir = path.join(WEB, ".next", "server", "app", dir);
  const names = (await readdir(appDir).catch(() => []))
    .filter((f) => f.endsWith(".html") && !f.startsWith("["))
    .map((f) => f.slice(0, -".html".length))
    .sort();
  const chosen = [...preferred.filter((n) => names.includes(n)), ...names.filter((n) => !preferred.includes(n))];
  return Object.fromEntries(chosen.slice(0, count).map((n) => [`/${dir}/${n}`, `${dir}/${n}.html`]));
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitFor(url) {
  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch(url, { redirect: "manual" });
      if (res.status < 500) return;
    } catch {}
    await sleep(500);
  }
  throw new Error(`App did not start at ${url}`);
}

/**
 * Script injected into each page: runs axe and writes the result into the title.
 * On the phone pass (?phone=1, 28.3) it also turns on axe's tap-target size rule and
 * reports anything wider than the screen, which on a phone means sideways scrolling.
 */
const probe = () => `
<script>
  addEventListener("load", () => setTimeout(async () => {
    await window.__drive;
    // Measure with the real font: before it loads, lines wrap differently (45.3).
    await document.fonts.ready;
    const phone = new URLSearchParams(location.search).has("phone");
    const r = await axe.run(document, {
      resultTypes: ["violations"],
      rules: phone ? { "target-size": { enabled: true } } : {},
    });
    const v = r.violations.map(x => ({ id: x.id, impact: x.impact, help: x.help, nodes: x.nodes.length,
      targets: x.nodes.slice(0, 3).map(n => n.target.join(" ")) }));
    if (phone && document.documentElement.scrollWidth > innerWidth + 1) {
      const wide = [...document.body.querySelectorAll("*")]
        .filter(el => el.getBoundingClientRect().right > innerWidth + 1)
        .map(el => el.tagName.toLowerCase() + (el.className && typeof el.className === "string" ? "." + el.className.trim().split(/\\s+/).join(".") : ""));
      v.push({ id: "horizontal-overflow", impact: "serious", nodes: wide.length, targets: wide.slice(0, 3),
        help: "Page is wider than the phone screen (" + document.documentElement.scrollWidth + "px > " + innerWidth + "px)" });
    }
    document.title = "AXE:" + btoa(unescape(encodeURIComponent(JSON.stringify({ width: innerWidth, violations: v }))));
  }, 500));
</script>`;

// Desktop in light and dark mode, then a phone-sized screen (28.3) in light mode.
const PASSES = [
  { name: "light", scheme: "light", size: "1280,900" },
  { name: "dark", scheme: "dark", size: "1280,900" },
  { name: "phone", scheme: "light", size: "500,900", phone: true },
];

const SAMPLE_PACK = {
  version: 1,
  user: "a11y-user",
  savedAt: 0,
  questions: [
    {
      id: "a11y-offline-1",
      stem: ["A sample stem for the accessibility check.", "Which option is right?"],
      options: [
        { letter: "A", text: "The first option" },
        { letter: "B", text: "The second option, which is longer so that it wraps onto a second line on a phone" },
        { letter: "C", text: "The third option" },
      ],
      answer: "B",
      explanation: ["B is right [1].", "A and C are not."],
      reasons: { A: "Not this one.", B: "This one." },
    },
    {
      id: "a11y-offline-2",
      stem: ["A second question."],
      options: [
        { letter: "A", text: "Yes" },
        { letter: "B", text: "No" },
      ],
      answer: "A",
      explanation: ["A."],
      reasons: {},
    },
  ],
};

/** The offline screen with a fake Preferences plugin, practice started, and optionally answered (wrongly). */
function withOfflinePack(html, answer) {
  const stub = `<script>
window.Capacitor = { Plugins: { Preferences: {
  get: async ({ key }) => ({ value: key === "lm-offline-pack" ? ${JSON.stringify(JSON.stringify(SAMPLE_PACK))} : null }),
  set: async () => {},
  remove: async () => {},
} } };
</script>`;
  const drive = `<script>
addEventListener("load", () => setTimeout(() => {
  document.getElementById("start").click();
  ${answer ? 'document.querySelector("#options .option").click();' : ""}
  const ok = !document.getElementById("practice").hidden && (${answer} ? !document.getElementById("feedback").hidden : true);
  if (!ok) {
    const img = document.createElement("img");
    img.id = "offline-practice-did-not-start";
    img.src = "data:image/gif;base64,R0lGODlhAQABAAAAACw=";
    document.body.appendChild(img);
  }
}, 150));
</script>`;
  return html.replace('<script src="site.js">', `${stub}<script src="site.js">`).replace("</body>", `${drive}</body>`);
}

/** The practice tools (43.5), checked again after a case is started, answered and checked. */
const TOOL_PAGES = ["/resources/abg", "/resources/apgar", "/resources/bishop", "/resources/parity"];

/**
 * A tool page driven to its explanation screen: start practising, choose the first answer
 * (or type a score into the number box, 44.1), check it, and wait for "Next case". axe waits for this (window.__drive). If a step can't
 * be done, an image with no text is added, which axe reports, so the run fails.
 */
function withAnsweredTool(html) {
  const drive = `<script>
window.__drive = new Promise((resolve) => {
  const typeScore = () => {
    const boxes = [...document.querySelectorAll("section:not([hidden]) input[inputmode=numeric]")];
    if (boxes.length === 0) return null;
    for (const box of boxes) {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(box, "1");
      box.dispatchEvent(new Event("input", { bubbles: true }));
    }
    return boxes[0];
  };
  const button = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t && !b.disabled);
  const steps = [
    () => button("Start practising"),
    () => document.querySelector("section:not([hidden]) fieldset input[type=radio]") || typeScore(),
    () => button("Check my answer"),
    () => button("Next case"),
  ];
  let step = 0, tries = 0;
  const tick = () => {
    const el = steps[step]();
    if (el) {
      if (step === steps.length - 1) return resolve();
      el.click();
      step++;
    } else if (++tries > 100) {
      const img = document.createElement("img");
      img.id = "tool-practice-did-not-finish-step-" + step;
      img.src = "data:image/gif;base64,R0lGODlhAQABAAAAACw=";
      document.body.appendChild(img);
      return resolve();
    }
    setTimeout(tick, 100);
  };
  addEventListener("load", () => setTimeout(tick, 100));
});
</script>`;
  return html.replace("</head>", `${drive}</head>`);
}

async function main() {
  await stat(path.join(WEB, ".next", "BUILD_ID")).catch(() => {
    throw new Error("Run `npm run build` first.");
  });
  const axeSource = await readFile(path.join(WEB, "node_modules", "axe-core", "axe.min.js"), "utf8");

  // 1. Start the built app and collect page HTML.
  const app = spawn("npx", ["next", "start", "-p", String(APP_PORT)], { cwd: WEB, stdio: "ignore" });
  const pages = {};
  let fileProblems = 0;
  try {
    await waitFor(`http://localhost:${APP_PORT}/login`);
    for (const route of PUBLIC_PAGES) {
      pages[route] = await (await fetch(`http://localhost:${APP_PORT}${route}`)).text();
    }
    for (const file of PUBLIC_FILES) {
      const res = await fetch(`http://localhost:${APP_PORT}${file}`, { redirect: "manual" });
      const ok = res.status === 200;
      if (!ok) fileProblems++;
      console.log(`${ok ? "✓" : "✗"}  ${file}: ${res.status}${ok ? "" : " (expected 200 without signing in)"}`);
    }
  } finally {
    app.kill();
  }
  for (const route of TOOL_PAGES) pages[`${route} (answered)`] = withAnsweredTool(pages[route]);
  const prerendered = {
    ...PRERENDERED_PAGES,
    ...(await builtPages("topics", ["respiratory", "asthma"], 2)),
    ...(await builtPages("questions", ["resp-pe-investigation-001"], 1)),
  };
  for (const [route, file] of Object.entries(prerendered)) {
    pages[route] = await readFile(path.join(WEB, ".next", "server", "app", file), "utf8");
  }
  // The phone app's offline screen (29.2), a plain file shipped inside the app.
  const offline = await readFile(path.join(WEB, "..", "mobile", "www", "offline.html"), "utf8").catch(() => null);
  if (offline) {
    pages["(app) offline screen"] = offline;
    // Offline practice (32.5): the same screen with a stand-in for the app's Preferences
    // plugin holding two saved questions, then started (and answered). If practice
    // doesn't start, an image with no text is added, which axe reports, so the run fails.
    pages["(app) offline practice, question"] = withOfflinePack(offline, false);
    pages["(app) offline practice, answered"] = withOfflinePack(offline, true);
  }

  // 2. Serve them with the built static assets and axe injected.
  const server = createServer(async (req, res) => {
    const url = new URL(req.url, "http://x");
    if (url.pathname === "/__axe.js") {
      res.setHeader("content-type", "text/javascript");
      return res.end(axeSource);
    }
    if (url.pathname.startsWith("/_next/static/")) {
      try {
        const file = path.join(WEB, ".next", "static", url.pathname.slice("/_next/static/".length));
        const type = file.endsWith(".css")
          ? "text/css"
          : file.endsWith(".js")
            ? "text/javascript"
            : "application/octet-stream";
        res.setHeader("content-type", type);
        return res.end(await readFile(file));
      } catch {
        res.statusCode = 404;
        return res.end();
      }
    }
    const route = url.searchParams.get("route");
    // Headless Chrome's window is at least 500 px wide, so the phone pass loads the page
    // in a 390 px frame (its own width for CSS and axe) and copies the result out.
    if (url.searchParams.has("phone") && !url.searchParams.has("framed")) {
      if (!pages[route]) {
        res.statusCode = 404;
        return res.end();
      }
      res.setHeader("content-type", "text/html");
      return res.end(`<!doctype html><html lang="en"><head><title>frame</title></head><body style="margin:0">
<iframe id="f" title="page" style="width:${PHONE_WIDTH}px;height:844px;border:0" src="/?route=${encodeURIComponent(route)}&phone=1&framed=1"></iframe>
<script>setInterval(() => { const t = document.getElementById("f").contentDocument?.title ?? ""; if (t.startsWith("AXE:")) document.title = t; }, 100);</script>
</body></html>`);
    }
    const html = pages[route];
    if (!html) {
      res.statusCode = 404;
      return res.end();
    }
    res.setHeader("content-type", "text/html");
    res.end(html.replace("</head>", `<script src="/__axe.js"></script>${probe()}</head>`));
  });
  await new Promise((r) => server.listen(SERVE_PORT, r));

  // 3. Check each page in light and dark mode.
  let serious = 0;
  try {
    for (const route of Object.keys(pages).filter((r) => !ONLY || r === ONLY)) {
      for (const { name, scheme, size, phone } of PASSES) {
        const url = `http://localhost:${SERVE_PORT}/?route=${encodeURIComponent(route)}${phone ? "&phone=1" : ""}`;
        const { stdout } = await run(
          CHROME,
          [
            "--headless=new",
            "--disable-gpu",
            // No proxy auto-detection: on some networks it held each page up for ~13 s (26.11).
            "--no-proxy-server",
            // Only localhost resolves, so remote files (such as a question's uploaded image)
            // fail at once instead of keeping the page waiting. The checks don't need them.
            "--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE localhost",
            `--window-size=${size}`,
            "--virtual-time-budget=8000",
            `--blink-settings=preferredColorScheme=${scheme === "dark" ? 0 : 1}`,
            "--dump-dom",
            url,
          ],
          { maxBuffer: 50 * 1024 * 1024 },
        );
        const match = /<title>AXE:([^<]*)<\/title>/.exec(stdout);
        if (!match) {
          console.log(`?  ${route} (${name}): axe did not finish`);
          serious++;
          continue;
        }
        const { width, violations } = JSON.parse(
          decodeURIComponent(escape(Buffer.from(match[1], "base64").toString("binary"))),
        );
        const bad = violations.filter((v) => v.impact === "serious" || v.impact === "critical");
        serious += bad.length;
        const mark = bad.length ? "✗" : "✓";
        const at = phone ? `, ${width} px wide` : "";
        console.log(`${mark}  ${route} (${name}${at}): ${violations.length} issue(s), ${bad.length} serious/critical`);
        for (const v of violations) {
          console.log(`     - [${v.impact}] ${v.id}: ${v.help} (${v.nodes}x) ${v.targets.join(" | ")}`);
        }
      }
    }
  } finally {
    server.close();
  }

  if (fileProblems) {
    console.log(`\n${fileProblems} public file(s) not served.`);
    process.exit(1);
  }
  if (serious) {
    console.log(`\n${serious} serious or critical issue(s).`);
    process.exit(1);
  }
  console.log("\nNo serious or critical issues.");
}

main().catch((e) => {
  console.error(e.message ?? e);
  process.exit(1);
});
