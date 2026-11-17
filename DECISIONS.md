# Decisions

Purpose: a log of non-obvious choices made while building LibreMedicine (what, when, why), so the owner can review and confirm or reverse them.

## Provisional defaults (owner to confirm)

All recorded 2026-11-17. Each is **provisional, owner to confirm**.

| # | Decision | Reason |
| --- | --- | --- |
| D1 | Code licence: **MIT** | PLAN.md names MIT as the simplest option; easy to switch to AGPL before outside code contributions arrive. |
| D2 | Question licence: **CC BY-SA 4.0** | Stated in PLAN.md; keeps credit with contributors and keeps adaptations open. |
| D3 | Login: **email and Google** (no university SSO yet) | Both are built into Supabase Auth; university SSO needs per-institution setup. |
| D4 | Unreviewed questions are **hidden unless the user opts in** | Safer default for a medical resource while accuracy depends on review. |
| D5 | First reviewers: **an allowlist of maintainers set by the owner** | Solves the bootstrap problem before any trust levels have been earned. |
| D6 | First exam **UKMLA**; **location tag on every question** | Decided in PLAN.md; the location tag lets the bank widen to other countries without changing format. |

## Build log

- 2026-11-17 (1.1) All question fields, including stem and explanation, live in YAML front matter; the Markdown body is optional reviewer notes. Why: one schema can validate everything, and no custom body parser is needed.
- 2026-11-17 (1.1) `options` is a mapping keyed A–E (A–D required, E optional). Why: makes "4 to 5 lettered options" and contiguous letters enforceable in the JSON Schema alone.
- 2026-11-17 (1.1) `difficulty_estimate` uses an integer 1–5 scale. Why: simple for authors; it is only a seed for the measured (Elo/IRT) rating.
- 2026-11-17 (1.1) `references` items are objects (`title`, `publisher`, optional `year`, `url`). Why: easier for reviewers to verify than free text; URL optional so authors never need to guess one.
- 2026-11-17 (1.1) Extra rule: `status: reviewed` requires a `last_reviewed` date. Why: a reviewed question with no review date would break the stale-review check in PLAN.md.
- 2026-11-17 (1.4) Python deps are installed in a local `.venv/` (gitignored); `pytest` is listed in `requirements.txt` alongside `pyyaml` and `jsonschema`. Why: the system Python had none of them, and one requirements file keeps setup to a single command.
- 2026-11-17 (1.4) The validator also enforces "reviewed needs a last_reviewed date" and takes an optional directory argument. Why: matches the spec's extra rule; the argument lets tests run it on fixture folders.
- 2026-11-17 (2.3) The pyloric stenosis question has no reference and carries `needs-reference`. Why: no UK national guideline for it could be named with certainty, and the rules forbid guessing.
- 2026-11-17 (2.4) Two questions in 2.4 test safe prescribing (warfarin with a high INR; choosing a UTI antibiotic alongside methotrexate), and the BNF is cited by title and publisher only, with no edition number. Why: the BNF is updated continuously, so naming an edition could go out of date or be wrong.
- 2026-11-17 (3.2) Until the web app exists, contributions are pull requests and error reports are GitHub issues with the question id in the title. Why: it is the only channel that exists now and matches the PR-based content model in PLAN.md.
- 2026-11-17 (3.3) The validator now skips `LICENSE.md` and `README.md` in `questions/` (explicit list, with a test). Why: TODO requires `questions/LICENSE.md`, and without the skip the validator failed on it as a question with no front matter.
- 2026-11-17 (4.1) Routes: `/topics`, `/topics/[tag]`, `/questions/[id]`, `/submit`, `/review`, `/review/[id]`; the rating prompt is a panel on the question page, not a route. Any signed-in user can submit; "contributor" is a credit earned by an accepted question, not a gate. Why: PLAN.md says anyone can submit, and a separate rating route would add a page load after every answer.
- 2026-11-17 (5.1) Node.js is not installed, so 5.1, 5.2, 5.4, 5.5, 5.6, 6.2 and 6.3 were skipped (logged in BLOCKERS.md) rather than hand-writing an app that cannot be built. Why: installing system software unattended was out of scope, and unbuildable code would only need redoing.
- 2026-11-17 (5.3) Role changes are blocked by a `BEFORE UPDATE` trigger rather than column grants. It allows the change if the caller is an admin, or is not an app user (for example the owner in the SQL editor making the first admin). Why: RLS limits rows, not columns, and Postgres column grants cannot tell app-level admins from ordinary users.
- 2026-11-17 (6.1) The manifesto names no competitors and makes no claims about user numbers. `web/content/` now exists before the app is scaffolded. When 5.1 runs, `create-next-app` may refuse a non-empty `web/`: move `content/` aside, scaffold, then move it back. Why: the task forbids unverifiable claims, and 6.1 does not need Node.
- 2026-11-17 (5.1) Scaffolded with `create-next-app` (Next.js 16.4, React 19), no Tailwind, no `src/` dir, `@/*` import alias, and removed the default Google Fonts in favour of a system font stack. Why: the task asks for simple default styling, and with no remote fonts the build works offline. The generated `web/AGENTS.md` is kept because `next dev` re-creates it anyway.
- 2026-11-17 (5.2) Supabase helpers live in `web/lib/supabase/` (`client.ts`, `server.ts`, and `env.ts`, which throws a clear setup error when the env vars are missing). `web/.gitignore` now has `!.env.example`. Why: the generated `.gitignore` ignored `.env*`, which would have hidden the example file, and a plain-English error points the owner to the setup guide instead of a cryptic crash.
- 2026-11-17 (5.4) Kept `cacheComponents: true` (the create-next-app default in Next 16.4). Anything that reads cookies or search params (header sign-in status, login form params) sits inside `<Suspense>`, so the rest of each page stays static. Why: this is the framework's current default, and turning it off would mean writing against an older model.
- 2026-11-17 (5.4) Login is one page with a single form: "Sign in" and "Create account" buttons share the email and password fields, and "Continue with Google" sits below. Sign-up asks for at least 8 characters. Errors are shown with an "Error:" text label plus a coloured border. Why: fewer screens on mobile; design notes say not to rely on colour alone.
- 2026-11-17 (5.4) A `?next=` path carries the user back after login. It goes through `safeNextPath()` (relative paths only), so it cannot redirect to another site. Why: 5.5 will send logged-out users to `/login`, and an unchecked redirect target would be an open redirect.
- 2026-11-17 (5.4) The sign-out button lives in a site header (in the root layout), which shows the user's email. The header and every auth path work with no Supabase keys set and show "Login is not set up yet" instead of crashing. Why: the owner has not finished docs/SETUP-supabase.md yet, and the site must still build and run.
- 2026-11-17 (5.4) `/login?error=` shows the text it is given (React escapes it, so it cannot run script). Why: the callback needs a simple way to pass Supabase error messages back. A later hardening step could map error codes to fixed messages so a crafted link cannot show misleading text.
- 2026-11-17 (5.5) The "middleware" is `web/proxy.ts`. Why: Next.js 16 renamed Middleware to Proxy; the behaviour is the same.
- 2026-11-17 (5.5) `isPublicPath()` (`web/lib/auth/public-paths.ts`) uses exact, case-sensitive matches for `/`, `/manifesto` and `/login` (trailing slash allowed), and a prefix match only for `/auth` and `/auth/...`. Any path with `.` or `..` segments, including percent-encoded ones, or with malformed encoding counts as not public. Why: the task names `/manifesto/x` and `/login-evil` as cases to block, and refusing dot segments stops `/auth/../x` from slipping past the prefix rule.
- 2026-11-17 (5.5) With no Supabase keys set, everyone counts as logged out (only public paths load). The proxy uses `getUser()`, not `getSession()`, and the code notes that row level security is the real protection. Why: fail closed; `getUser()` checks the token with Supabase instead of trusting the cookie.
- 2026-11-17 (5.6) Vitest 5 runs `*.test.ts` files next to the code (`npm test` = `vitest run`). `@types/node` was raised from ^20 to ^24 to meet Vitest's peer range rather than using `--legacy-peer-deps`. `safeNextPath()` is tested too. The tests found a real bug: `//` collapsed to `/` and counted as public. It is now refused (any path containing `//`). Why: keeps the dependency tree honest; the redirect check is the other security-relevant pure function.
- 2026-11-17 (6.2) The manifesto is rendered with `react-markdown`, which builds React elements and needs no raw-HTML injection, from `web/content/manifesto.md` via a cached file read, so `/manifesto` prerenders as static HTML. The new site footer has the Manifesto link and a one-line "study aid, not clinical advice; drafts awaiting review" notice. Why: safe by default with no MDX build setup; the design notes ask for review status to be clear everywhere.
