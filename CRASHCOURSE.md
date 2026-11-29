# LibreMedicine crash course (for AI assistants)

Read this first when you join this repository. It tells you what the project is, how it's built, how work is organised and the rules you must follow. It was written on 22 November 2026. Facts that change often (open tasks, counts) may have moved on, so check the files it points to.

## 1. What this project is

LibreMedicine is a free, open question bank for medical students: single-best-answer (SBA) questions, written and improved by the people who use it. The first target exam is the UK Medical Licensing Assessment (UKMLA).

- **Open bank, no review step.** A question goes live as soon as it's written. Anyone signed in can edit any question, and every version is kept. Poor questions sink through ratings and error reports.
- **Everything openly licensed.** Questions are CC BY-SA 4.0. The code is AGPL-3.0-or-later (decided 28 Nov 2026); the source is public at https://github.com/jfbeda/LibreMedicine.
- **Status:** built but not yet deployed. All 12 database migrations have been run on the owner's live Supabase project, and `supabase/tests/rls_check.sql` passes. The next milestone is a small invite-only beta (`docs/BETA-CHECKLIST.md`).

The owner (the human you work for) is a UK medical student. They give requests in plain English and expect you to work autonomously.

## 2. Rules you must follow

These come from `.claude/CLAUDE.md` and `TODO.md`. They override your defaults.

**How to work**
- Work through `TODO.md` strictly top to bottom: do the first unticked `- [ ]` task, check its "Done when" line, tick it (`- [x]`), commit, then move on.
- Don't ask the owner questions mid-task. Pick the most reasonable option and log each non-obvious choice (what and why) in `DECISIONS.md`.
- Commit after each completed task with a clear message (the convention is `NN.N: Short description`).
- If a task needs something only the owner can do (an account, a key, a deployment, a decision), write it in `BLOCKERS.md` with exact steps, and carry on with everything else.
- The "Check everything and add tasks that remain" task at the end of each phase: run every check, update `docs/STATUS.md`, add follow-ups as new `- [ ]` tasks under a "Follow-ups" heading at the end of the Tasks section (the owner's rule since 28 Nov 2026; details in `TODO.md`, "How to use this list"), then tick it. Don't add another "check everything" task for them. Only owner-only or launch-only items go under **Parked**, which isn't active work.
- When the owner asks you to "add to the todo list", add a well-specified task (what, where in the code, suggested approach, a "Done when" line) to the right phase, commit it, and **don't start it** unless they say so.

**Medical content (important)**
- Never invent references, guideline numbers or statistics. Cite only sources you are certain exist; otherwise leave the reference out and add the `needs-reference` tag.
- Every question you write must be original (not copied or closely paraphrased from any paid bank, textbook or past paper) and must carry `status: draft-needs-clinical-review` in its front matter.

**Care with the working tree**
- The owner edits some files themselves (notably `web/content/manifesto.md` and `.claude/*`). Never commit their uncommitted changes unless asked; stage only your own files. If you must edit a file they've also changed, stage just your hunk (for example with `git hash-object -w` and `git update-index --cacheinfo`).
- Don't change the manifesto's wording; it's the owner's voice. Suggest changes instead.

**A Stop hook keeps you going.** `.claude/hooks/keep_going.py` stops you from ending your turn while unticked tasks remain, with safety limits (3 blocks without progress, 60 in total). So a turn that starts with "get started" may run through several tasks.

## 3. Repository map

```text
.claude/            Working rules (CLAUDE.md), settings and the keep-going hook
questions/          One Markdown file per question (YAML front matter); _template.md; LICENSE.md
schema/             question.schema.json: JSON Schema for a question file
scripts/            validate_questions.py (Python validator) and tests/ (pytest, with fixtures)
supabase/
  migrations/       0001 to 0012 SQL migrations, all with row level security
  tests/            rls_check.sql: security checks that run and then roll back
web/                Next.js app (TypeScript, App Router); see section 5
docs/               Format spec, setup guides, status, beta checklist, open decisions, design notes
.github/workflows/  ci.yml: validator, pytest, lint, tests and build on every push
PLAN.md             The design and the reasons behind it (source of truth)
TODO.md             Phased task list (the work queue) plus the Parked list
DECISIONS.md        Dated log of every non-obvious choice, by task number
BLOCKERS.md         What's waiting on the owner (resolved items stay, marked "Resolved")
README.md           Public-facing overview
CONTRIBUTING.md     How to write and check a question
```

Key docs: `docs/question-format.md` (the full format spec), `docs/STATUS.md` (what's done, not done, and how to run each check), `docs/BETA-CHECKLIST.md`, `docs/OPEN-DECISIONS.md`, `docs/SETUP-supabase.md`, `docs/SETUP-vercel.md`, `docs/SETUP-local-database.md`, and `docs/design/` (user flows, screens, wireframes).

## 4. The question format

Each question is `questions/<id>.md`: YAML front matter between `---` lines, optionally followed by free-text notes for editors (not shown to students). The filename must equal `id`. Fields (full spec in `docs/question-format.md`):

- `id`, `format_version: 1`, `stem`, `options` (4 or 5, keyed `A` to `E`), `answer` (one letter), `explanation`, `tags` (at least one, kebab-case), `difficulty_estimate` (1 to 5), `references` (a list of `title`, `publisher`, optional `year` and `url`; it may be empty only with the `needs-reference` tag), `author` (a username or `Anonymous`), `original_work: true`.
- Optional: `location` (e.g. `UK`), `exam` (e.g. `UKMLA`), `image` (`url` and `alt`), and the legacy `status` and `last_reviewed`.
- **Options are always stored in alphabetical (natural) order** ("2 mg" before "10 mg"). When a question is saved on the site, `sortOptions` (`web/lib/questions/order.ts`) re-letters the options and updates the answer and the explanation to match. The validator rejects files whose options are out of order.
- **Explanation placeholders** (task 18.2): `\correct` (the correct answer's letter) and `\answerA` to `\answerE` (that option's letter). They're re-lettered with the options and shown as plain letters (`web/lib/questions/placeholders.ts`). Bare letters in sentences can end up pointing at the wrong option. The older style, lines starting `B: …`, is also re-lettered automatically.
- The 20 seed questions were written by Claude and keep `status: draft-needs-clinical-review`. They're test questions: the owner will replace them with good ones during the beta (28 Nov 2026), so don't spend effort polishing them or finding their references, but keep them valid, because tests and checks use them.

## 5. The web app (`web/`)

**Stack:** Next.js 16 (App Router, Turbopack, React 19), TypeScript, Supabase (Postgres, auth and storage), plain CSS in `app/globals.css` (no Tailwind), Vitest for tests, axe-core for accessibility.

**This Next.js isn't the one in your training data.** `web/AGENTS.md` says to read `node_modules/next/dist/docs/` before relying on memory. Things you'll meet:
- `proxy.ts` replaces middleware. It refreshes the session and sends logged-out visitors to `/login`, except on public paths (`lib/auth/public-paths.ts`: `/`, `/manifesto`, `/licences`, `/privacy`, `/login`, and anything under `/auth`).
- `"use cache"` with `cacheTag`/`cacheLife`, and `updateTag()` after writes (tags `BANK_TAG` and `QUALITY_TAG`).
- Partial prerendering: pages are static shells with session-dependent parts streamed in behind `<Suspense>`.
- `LayoutProps<"/">` and similar generated route types.

**Where questions come from:** `lib/questions/data.ts` → `getBank()` merges the question **files** (read at build time) with **`bank_questions`** rows from Supabase (questions written or edited on the site). A database row replaces the file with the same id; hidden rows remove the question; rows that fail the schema are skipped (`lib/questions/merge.ts`). `npm run export-questions` copies site questions back into `questions/` so the repository stays forkable.

**The main areas (`web/app/`):**
- `/`: landing page, a full-screen hero with a decorative question sketch.
- `/practice`: the practice form (topics, filters, difficulty, count, order); `/practice/results`.
- `/topics`, `/topics/[tag]`: the topic browser.
- `/questions/[id]`: answer a question (`QuestionPlayer.tsx`). The server checks the answer and saves the attempt (`actions.ts`, `submitAnswer`), and the explanation is only sent after answering. Afterwards `AnsweredOptions.tsx` shows right and wrong, plus "how others answered" bars. There are also rating and difficulty prompts, error reports, `/edit` and `/history`.
- `/submit`: write a question (`SubmitForm.tsx`, live preview, image upload). The same form edits existing questions.
- `/my-questions`, `/progress`, `/account`, `/login`, `/auth/*` (callbacks), `/manifesto` (rendered from `web/content/manifesto.md`), `/licences`, `/privacy`.
- Admin only: `/moderation` and `/admin/people`.

**Domain logic lives in `web/lib/`, mostly as pure functions with tests next to them:**
- `questions/`: types, loading, merging, `order.ts` (natural sort and re-lettering), `placeholders.ts`, `answer.ts` (`checkAnswer`), `distribution.ts` (answer percentages), `topics.ts`.
- `quality/`: star ratings ranked by the Wilson lower bound; low-rated questions are shown less, then hidden; admins can keep a question visible. The thresholds are constants in `ranking.ts`.
- `difficulty/`: Elo replayed over each person's first attempts. "Measured" difficulty needs 20 people; before that, the author's estimate is nudged by difficulty votes.
- `moderation/`: error reports work as flags; reports from 3 different people take a question out of rotation.
- `submissions/build.ts`: form validation (`submissionProblems`, shared by the browser and the server) and `buildQuestion`.
- `practice/`, `progress/`, `reports/`, `images/`, `auth/`, `supabase/` (clients and the **hand-written** `database.types.ts`, which you must update whenever you add a migration).

**Database (`supabase/migrations/`):** profiles and roles (`user`/`admin`, plus leftover `reviewer`/`contributor` values from the old review model); `attempts` (private, immutable; shared statistics count each person's **first** attempt only); ratings; difficulty votes; reports; `bank_questions` and `question_versions`, written only through the `save_question()` RPC (rate-limited to 30 an hour); admin revert and hide; rating and report totals readable by anyone; the `question-images` storage bucket (1 MB, JPEG/PNG/WebP, each user uploads into their own folder); and `attempts.chosen_text` with `answer_choice_counts()` (0012). Shared statistics come from SECURITY DEFINER functions that return totals only. Every new migration should add checks to `rls_check.sql`, and the owner runs it by hand in the Supabase SQL Editor (add a BLOCKERS.md line for that).

**Degrading gracefully is a pattern here.** The app builds and runs without Supabase keys or newer migrations (it falls back to the question files, and features that need data quietly drop out). Keep that true. For example, `submitAnswer` retries the insert without `chosen_text` if the column is missing.

**Design and accessibility rules:** mobile first; colours are tokens on `:root` with a dark theme through `prefers-color-scheme`; meaning is never carried by colour alone (always words or icons too); 44px tap targets; focus is moved to results; `prefers-reduced-motion` is respected. The logo (a joined "LM" monogram since 23.4; variants in `docs/design/logo-variants.md`) is `components/Logo.tsx`, `app/icon.svg` and `app/apple-icon.png`. British English throughout ("Practise" as a verb, "licences", "paediatrics").

## 6. Running and checking things

```bash
# Question files (from the repo root; a .venv exists with pyyaml, jsonschema and pytest)
.venv/bin/python scripts/validate_questions.py
.venv/bin/python -m pytest -q scripts/tests

# Web app (inside web/)
npm run dev          # http://localhost:3000 (the owner often already has one running; reuse it)
npx eslint app components lib
npx tsc --noEmit     # a stale .next/types can cause false errors; run `npx next build` to regenerate
npx vitest run       # or: npm test
npx next build
npm run a11y         # needs a build first; axe in headless Chrome, light and dark
```

"Every check" means: the validator, pytest, lint, the type-check, Vitest, the build and a11y. Report results honestly, with numbers.

**Checking pages visually:** Google Chrome is installed. Headless `--screenshot` won't go narrower than about 500px, so for phone widths drive Chrome over the DevTools protocol (`--remote-debugging-port`, `Emulation.setDeviceMetricsOverride`) and check `document.documentElement.scrollWidth` for sideways scrolling. Check widths 390, 820 and 1280 to 1440, in both themes.

**Signed-in pages** redirect to `/login` without a session, and their prerendered shells don't hydrate when served statically. To test a client component (for example the submit form), create a **temporary** page under `web/app/auth/<name>/` (public, so the dev server serves it), drive it, then delete it and never commit it. Log in `DECISIONS.md` that you did. If the dev server was running while the temporary page existed, its generated route types (`web/.next/dev/types/validator.ts`) keep pointing at the deleted page and `next build` then fails with "Cannot find module …/app/auth/<name>/page.js". Restart the dev server to regenerate them, or remove that page's block from the file (it's generated and gitignored).

## 7. Where things stand (November 2026)

- Phases 0 to 18 are done. Recent work: the layout clean-up and new logo, a Start button at the top of Practise (18.1), explanation placeholders and template (18.2), and "how others answered" bars (18.3).
- **Open tasks:** Phase 19 (a "minor edit" option, options numbered 1 to 5 in the editor, optional reference title and publisher, the stretched image in the uploader) and Phase 20 (community tags, Stack Exchange style; since 23.2 there is no fixed list of specialties at all, only tags). Read the task notes in `TODO.md`; they're detailed.
- **Waiting on the owner** (`BLOCKERS.md`): deploying to Vercel, the contact email setting, an email sender (SMTP), owner decisions (code licence, next exam), and generated database types.
- **Known stale text:** `README.md` still says only the first migration has been run on the live project; all 12 have been.

## 8. Tips that save time

- `DECISIONS.md` is the memory of why things are the way they are. Search it by task number before changing behaviour.
- Tests sit next to the code (`*.test.ts`); new logic should come with tests.
- When you change the question format, update all of these together: the schema, the Python validator and its tests, `lib/submissions/build.ts`, `docs/question-format.md`, `questions/_template.md` and `CONTRIBUTING.md`.
- Keep text for the owner short and plain. They read summaries, not diffs.
