# LibreMedicine — To do

_Last updated: 17 November 2026_

## How to use this list (read first)

- Source of truth for the project is `PLAN.md`. Read it before starting.
- Work strictly top to bottom. Do the first unticked task only, check its "Done when" line, tick it (`- [x]`), commit, then move on.
- Each task has indented notes underneath it. Read them in this file; the reminder you get between tasks only quotes the task title.
- Never do human-only steps (creating accounts, API keys, deployments, clinician review). Where a task needs one, write the instructions in a doc, add a line to `BLOCKERS.md`, and carry on.
- Only the `- [ ]` lines in the Tasks section count as work. The "Parked" section at the bottom is deliberately NOT active.
- If a "Done when" check can't be run (no network, missing tool), say so in `BLOCKERS.md` and tick the task only if everything else in it is done.

## Tasks

### Phase 0: Set up

- [x] **0.1 Create the repo skeleton**
  Create folders `questions/`, `schema/`, `scripts/`, `docs/`, `docs/design/`. Add `.gitignore` (ignore `.env*` except `.env.example`, `node_modules`, `.next`, `__pycache__`, `.claude/keepgoing_state.json`), plus `DECISIONS.md` and `BLOCKERS.md` with a heading and one-line purpose each.
  Done when: all folders and files exist and are committed.

- [x] **0.2 Record the provisional decisions**
  In `DECISIONS.md`, log these defaults, each marked "provisional, owner to confirm": code licence MIT (simplest option in PLAN.md); question licence CC BY-SA 4.0; login via email and Google (no university SSO yet); unreviewed questions hidden unless the user opts in; first reviewers are an allowlist of maintainers set by the owner; first exam UKMLA, location tag on every question.
  Done when: each default appears in `DECISIONS.md` with date and one-line reason.

### Phase 1: Question format

- [x] **1.1 Write the question format spec**
  Create `docs/question-format.md`. One question = one Markdown file with YAML front matter and a body. Define every field with type, whether required, and allowed values: `id` (unique, matches filename), `format_version`, `status` (`draft-needs-clinical-review` or `reviewed`), `stem`, `options` (4 to 5, lettered), `answer` (exactly one letter), `explanation` (why the answer is right and why each wrong option is wrong), `tags` (topic tags), `location` (e.g. UK), `exam` (e.g. UKMLA), `difficulty_estimate` (state the scale), `references` (list, may be empty only if tag `needs-reference` is present), `author`, `original_work` (must be true: contributor confirms it is their own, released CC BY-SA 4.0), `last_reviewed` (date or null). Include one complete worked example.
  Done when: every field above is documented and the example is internally consistent.

- [x] **1.2 Write the JSON Schema**
  Create `schema/question.schema.json` matching the spec exactly (enums, required fields, option count, date format).
  Done when: the file is valid JSON and every spec field is in it.

- [x] **1.3 Write the question template**
  Create `questions/_template.md`: a fully commented blank question a contributor can copy.
  Done when: the template follows the spec and has a comment for every field.

- [x] **1.4 Write the validator script**
  Create `scripts/validate_questions.py` (Python, using `pyyaml` and `jsonschema`; add `requirements.txt`). For every `questions/*.md` except files starting with `_`: parse front matter, validate against the schema, and also check: filename equals `id`, ids unique, `answer` is one of the option letters, `original_work` is true, `references` empty implies `needs-reference` tag, explanation not empty. Print clear errors and exit non-zero on failure.
  Done when: the script runs on an empty `questions/` folder without error.

- [x] **1.5 Test the validator**
  Create `scripts/tests/` with pytest tests and fixtures: one valid question and at least six invalid ones (one per rule above). Add a short "Running checks" section to `docs/question-format.md`.
  Done when: `pytest scripts/tests` passes.

### Phase 2: Example questions

All questions here must be written from scratch by you, in a single-best-answer clinical vignette style, 5 options each. Do not reproduce or closely rework any question from PassMedicine, Quesmed, textbooks or past papers. Every question gets `status: draft-needs-clinical-review`, `author: claude-draft`, `original_work: true`. For `references`, name a source only if you are certain it exists and is relevant (guideline title and issuing body); otherwise leave empty and add the `needs-reference` tag. Never invent guideline numbers or statistics.

- [x] **2.1 Write 5 questions: cardiovascular and respiratory**
  Spread across at least 3 distinct conditions, mixed difficulty estimates.
  Done when: 5 files in `questions/` and `python scripts/validate_questions.py` passes.

- [x] **2.2 Write 5 questions: gastroenterology, endocrine and renal**
  At least 3 distinct conditions, mixed difficulty.
  Done when: 5 more files and the validator passes.

- [x] **2.3 Write 5 questions: neurology, psychiatry and paediatrics**
  At least 3 distinct conditions, mixed difficulty.
  Done when: 5 more files and the validator passes.

- [x] **2.4 Write 5 questions: obstetrics and gynaecology, emergency medicine, and prescribing safety**
  At least 3 distinct conditions, mixed difficulty. At least one should test a safe prescribing decision.
  Done when: 5 more files (20 total) and the validator passes.

- [x] **2.5 Create the review pack for the human clinician**
  Create `docs/clinical-review-checklist.md` (what a reviewer must check: factual accuracy against current UK guidance, one clearly best answer, plausible distractors, explanation correct, references real, no copied wording, difficulty sensible). Create `docs/seed-questions.md`: a table of all 20 questions (id, topic, location, difficulty estimate, references present yes/no) and a reminder that none are reviewed.
  Done when: both files exist and the table lists all 20 questions.

### Phase 3: README and contribution docs

- [x] **3.1 Write README.md**
  Cover: what LibreMedicine is and why, how it works (submit, review, answer, rate), current status (early; seed questions are unreviewed drafts), the planned stack, licences, links to `docs/` and `PLAN.md`. Keep it under about 150 lines, plain language, no overclaiming.
  Done when: README exists and every link in it resolves to a real file.

- [x] **3.2 Write CONTRIBUTING.md**
  Cover: how to write a question with the template, run the validator, what makes a question good, the originality rules (own work only; never copy or reword paid banks or textbooks), the contributor confirmation wording (original, released under CC BY-SA 4.0), how review works, and how errors are reported.
  Done when: file exists, links resolve, and the steps match `docs/question-format.md`.

- [x] **3.3 Add licence files**
  Add `LICENSE` (MIT text, provisional, copyright line "LibreMedicine contributors"). Add `questions/LICENSE.md` stating questions are CC BY-SA 4.0, with a link to the official Creative Commons legal text (do not retype the legal code from memory). Add a "Licences" section to README explaining the split and that the code licence is still to be confirmed.
  Done when: all three exist and README explains them.

### Phase 4: Interface design

- [x] **4.1 List the screens and routes**
  Create `docs/design/screens.md`: for each of landing, login, topic browser, question and explanation, rating prompt, submission form, review queue: the route, who can see it (logged out, user, contributor, reviewer), what data it needs, and the main actions.
  Done when: all seven screens are covered.

- [x] **4.2 Draw the wireframes**
  Create `docs/design/wireframes.md`: a plain-text (ASCII) wireframe for each screen, mobile layout first, with a short note on how it changes on desktop.
  Done when: every screen in `screens.md` has a wireframe.

- [x] **4.3 Draw the user flows**
  Create `docs/design/user-flows.md` with Mermaid diagrams for: first visit to first answered question; submitting a question through to publication; reporting an error through to re-review.
  Done when: three diagrams exist and match PLAN.md.

- [x] **4.4 Write the design notes**
  Create `docs/design/design-notes.md`: mobile-first, accessible (WCAG AA contrast, keyboard use, not colour alone to show right and wrong), a short component list, and how "unreviewed" and "reviewed" are shown clearly on every question.
  Done when: file exists and covers accessibility and review labelling.

### Phase 5: Web app and login

- [x] **5.1 Scaffold the Next.js app**
  Create the app in `web/`: Next.js, TypeScript, App Router, ESLint. Keep the default styling simple.
  Done when: `npm run build` and `npm run lint` pass in `web/`.

- [x] **5.2 Add Supabase client setup**
  Install `@supabase/supabase-js` and `@supabase/ssr`. Add browser and server client helpers. Add `web/.env.example` with `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` (placeholder values only). Never create or commit real keys.
  Done when: build passes and `.env.example` exists.

- [x] **5.3 Write the profiles migration**
  Create `supabase/migrations/0001_profiles.sql`: a `profiles` table linked to `auth.users`, a `role` column (user, contributor, reviewer, admin; default user), a trigger that creates a profile on sign-up, row level security on, and policies so users can read their own profile and only admins can change roles. Comment each policy in plain English.
  Done when: the SQL is complete and commented. Add to `BLOCKERS.md` that it has not been run against a real database.

- [x] **5.4 Build login and sign-up**
  Create `/login` (email and password sign-up and sign-in, plus "Continue with Google"), `/auth/callback`, and a sign-out button. Show clear error messages.
  Done when: build and lint pass.

- [x] **5.5 Protect the routes**
  Add middleware so logged-out visitors can only see `/`, `/manifesto`, `/login` and `/auth/*`; everything else redirects to `/login`. Put the "is this path public" logic in a small pure function.
  Done when: build passes.

- [x] **5.6 Test the route rules**
  Add Vitest and write tests for the public-path function (allowed paths, blocked paths, tricky cases like `/manifesto/x` and `/login-evil`).
  Done when: `npm test` passes in `web/`.

- [x] **5.7 Write the Supabase setup guide for the owner**
  Create `docs/SETUP-supabase.md`: numbered, beginner-friendly steps to create a project, copy the URL and anon key into `web/.env.local`, enable email and Google providers, set redirect URLs for local and production, run the migration, and make the first admin. Add a line to `BLOCKERS.md`: login can't be tested live until the owner completes this.
  Done when: guide exists and `BLOCKERS.md` mentions it.

### Phase 6: Landing page and manifesto

- [x] **6.1 Draft the manifesto**
  Create `web/content/manifesto.md` (400 to 600 words): why a free, open, community-built question bank beats paid subscriptions, grounded in PLAN.md (open licence, no lock-in, transparent difficulty and quality, review and citations). Stay factual and fair: make no claims about specific competitors' quality or prices, and be honest that accuracy depends on review and the bank is early.
  Done when: file exists, within the length, and makes no unverifiable claims about named companies.

- [x] **6.2 Add the manifesto page**
  Render the markdown at the public `/manifesto` route, with a link in the site footer.
  Done when: build and lint pass.

- [x] **6.3 Build the landing page**
  Create `/` with a short pitch, the submit, review, answer, rate loop in a sentence each, a login button, and a link to the manifesto.
  Done when: build and lint pass.

### Phase 7: Wrap up

- [x] **7.1 Check everything and write a status report**
  Run the question validator, `pytest scripts/tests`, and in `web/` run build, lint and tests. Fix any failures. Create `docs/STATUS.md`: what is done, what is not, what needs the owner (accounts, clinician review, licence decision), and how to run each check.
  Done when: all checks pass (or failures are listed in `BLOCKERS.md`) and `STATUS.md` exists.

- [x] **7.2 Add tasks that remain**
  Re-read `PLAN.md` and compare with what exists. Add any new follow-up work as plain bullets in the Parked section below, NOT as `- [ ]` lines, so the loop does not run on unattended. Then tick this task.
  Done when: Parked section is updated.

### Phase 8: Questions in the app (moved from Parked on 17 Nov 2026, at the owner's request)

- [x] **8.1 Load questions into the app**
  Build-time loader in `web/lib/questions/`: read `questions/*.md` (skipping `_` files, `LICENSE.md` and `README.md`), parse the YAML front matter, and validate it against `schema/question.schema.json` (reuse the schema, don't copy it), plus the filename-equals-`id` and answer-is-an-option rules. An invalid question must fail the build with a clear message. The Markdown body (reviewer notes) is not shown to students.
  Done when: Vitest tests load all 20 questions and pass, and build and lint pass.

- [x] **8.2 Topic browser**
  `/topics` lists the specialty topics with question counts (and how many are unreviewed). `/topics/[tag]` lists that topic's questions, each with a reviewed/unreviewed label and its difficulty estimate. Per D4, unreviewed drafts are hidden until the user ticks "Include unreviewed drafts", which is remembered in the browser. Follow wireframe 3.
  Done when: build and lint pass, and every specialty with questions has a page.

- [x] **8.3 Question page**
  `/questions/[id]` shows an always-visible "Unreviewed draft" banner (when unreviewed), the stem and options; after answering it shows correct/incorrect in words and icons (not colour alone), the right answer, the explanation, references (or "needs a reference"), location, exam, last-reviewed date, and a "Next question" link within the topic. Answers are not saved yet (the attempts table is still parked). Follow wireframe 4.
  Done when: build, lint and tests pass, and all 20 question pages are prerendered.

## Parked (not active: do not start these)

When you are ready for the next stage, change a bullet to `- [ ]`.

- Attempts table and recording answers (with row level security)
- Rating prompt after answering, and Wilson lower-bound quality ranking (pure functions with tests first)
- Difficulty rating from attempts (Elo-style first; IRT later), starting from the author's estimate
- "Report an error" button feeding the review queue
- Submission form that opens a pull request through the GitHub API
- Review queue, trusted-reviewer permissions and trust levels
- Resolve open questions in `PLAN.md`: next exam or country, MIT vs AGPL, reviewer bootstrap, unreviewed visibility

Added in 7.2 (17 Nov 2026), from re-reading PLAN.md:

- Personal progress page: answer history, weak topics, and a "revisit" list (PLAN.md, Accounts)
- Early "how hard was this?" prompts while a question has few attempts, switched off once answer data takes over (PLAN.md, Difficulty)
- Filter questions by difficulty in the topic browser (PLAN.md, Difficulty)
- User setting to opt in to seeing unreviewed questions, default off per D4 (PLAN.md, Medical accuracy)
- Stale-review check: questions past a set age since `last_reviewed` go back to the review queue (PLAN.md, Medical accuracy)
- Retirement: flag questions that stay low-rated after many ratings for rewrite or removal (PLAN.md, Quality)
- Error reports above a threshold pull a question out of rotation until re-reviewed (PLAN.md, Quality)
- Contributor confirmation checkbox (original work, CC BY-SA 4.0) on the submission form (PLAN.md, Licensing)

Found while building (17 Nov 2026):

- Continuous integration: a GitHub Actions workflow running the question validator, pytest, and `npm run build`, `lint` and `test` in `web/`
- Deploy to Vercel once the owner has a Supabase project (owner step), then add the production redirect URL
- Test the profiles migration locally with the Supabase CLI and add SQL tests for the role-change trigger and RLS policies
- Generate TypeScript database types from Supabase and use them in the client helpers
- Signed-in users who open `/login` go straight to `/topics` (docs/design/screens.md), and the landing page shows "Start practising" for them, once `/topics` exists
- Harden `/login?error=` by mapping error codes to fixed messages, so a crafted link can't show misleading text
- Add a Licences page or link in the footer (wireframe 1 shows one)
- Automated accessibility check (for example axe) on the landing, manifesto and login pages
