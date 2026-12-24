# LibreMedicine — To do

_Last updated: 8 December 2026_

## How to use this list (read first)

- Source of truth for the project is `PLAN.md`. Read it before starting.
- Work strictly top to bottom. Do the first unticked task only, check its "Done when" line, tick it (`- [x]`), commit, then move on.
- Each task has indented notes underneath it. Read them in this file; the reminder you get between tasks only quotes the task title.
- Never do human-only steps (creating accounts, API keys, deployments, clinician review). Where a task needs one, write the instructions in a doc, add a line to `BLOCKERS.md`, and carry on.
- Only the `- [ ]` lines in the Tasks section count as work. The "Parked" section at the bottom is deliberately NOT active.
- Follow-ups (owner's rule, 28 Nov 2026, matching `.claude/CLAUDE.md`): when a "Check everything" task finds follow-up work, add it as new `- [ ]` tasks, each with notes and a "Done when" line, under a "### Follow-ups" heading at the end of the Tasks section (create it if it isn't there). Don't add another "Check everything" task for them. Put only these in Parked or BLOCKERS.md instead: things that need the owner (an account, a decision, a deployment) and things that only matter for a public launch.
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

### Phase 9: Owner requests: labels, home page and layout (added 17 Nov 2026)

- [x] **9.1 Replace review warnings with a simple "Not reviewed" tag**
  Owner's decision (17 Nov 2026): remove the warning banners and notices about clinical review (question page banner, `/topics` notice, landing "Early project" notice, the second footer sentence, "(not yet checked by a clinician)" text). Unreviewed questions just carry a small "Not reviewed" tag; reviewed ones carry "Reviewed". Remove the "Include unreviewed drafts" opt-in, so all questions show, and record in DECISIONS.md that this replaces D4. Keep `status: draft-needs-clinical-review` in the question files (CLAUDE.md rule) and keep the one-line "A study aid, not clinical advice" footer disclaimer.
  Done when: no review warning text remains in `web/app` or `web/components` (grep), the tag shows on topic lists and question pages, and build, lint and tests pass.

- [x] **9.2 Home page for signed-in users**
  When signed in, `/` shows one clear "Start questions" button (to `/practice` once 11.1 exists; `/topics` until then) instead of the login button. Signed-in users who open `/login` are sent to the same place (docs/design/screens.md). Keep the static shell fast: only the button area reads the session, inside Suspense.
  Done when: logged-out visitors still see "Log in or sign up", signed-in users see "Start questions", and build and lint pass.

- [x] **9.3 Improve the website layout**
  Review every page on mobile and desktop and tidy it up: a proper header nav for signed-in users (Home, Topics, Practice, My questions, Write a question) that collapses into a menu on mobile; consistent page widths, spacing and type sizes; desktop layouts from the wireframes (topic grid, explanation beside the options on wide screens); a footer with Manifesto and a Licences page (wireframe 1). Keep WCAG AA contrast and keyboard use (docs/design/design-notes.md). Log the layout choices in DECISIONS.md.
  Done when: every page has been checked at phone and desktop widths, no horizontal scrolling on mobile, and build and lint pass.

- [x] **9.4 Email confirmation link that works on any device**
  Add `/auth/confirm` using Supabase's `token_hash` + `verifyOtp` flow, so the link works in a different browser or on a phone. Update `docs/SETUP-supabase.md` with the one-line email template change (owner step; add to BLOCKERS.md until done). Keep `/auth/callback` for Google.
  Done when: build, lint and tests pass, and the guide explains the template change.

- [x] **9.5 Harden login error messages**
  Map error codes passed to `/login?error=` to fixed messages, so a crafted link can't show misleading text. Unknown codes show a generic message.
  Done when: Vitest tests cover known and unknown codes, and build passes.

### Phase 10: Saving answers, ratings and difficulty

- [x] **10.1 Attempts table**
  Migration `0002_attempts.sql`: one row per answer (user, question id, chosen letter, correct, time). RLS: users insert and read only their own attempts; aggregate counts per question readable by signed-in users (view or function, no personal data). Extend the SQL check script. Add to BLOCKERS.md that the owner must run it.
  Done when: SQL is complete and commented, and the check script covers it.

- [x] **10.2 Record answers**
  Submitting an answer calls a Server Action that checks the answer on the server and saves the attempt (always verify the user inside the action). The client no longer needs the answer before submitting.
  Done when: build, lint and tests pass (pure answer-check logic tested).

- [x] **10.3 Personal progress**
  `/progress`: answer history, accuracy by topic (weak topics first), and a "revisit" list of questions answered wrongly. Show "answered · correct" counts on topic cards (wireframe 3).
  Done when: build, lint and tests pass.

- [x] **10.4 Rating prompt and quality ranking**
  After answering, sometimes ask the user to rate the question (clear? fair? useful explanation?), stored in a `ratings` table with RLS. Write the Wilson lower-bound score as a pure function with tests first, then use it to rank questions.
  Done when: Wilson tests pass, migration is commented, and build passes.

- [x] **10.5 Difficulty from answers**
  Elo-style rating of questions (and users) from attempts, starting from the author's estimate. Pure functions with tests first. While a question has few attempts, occasionally ask "how hard was this?" and stop once answer data takes over. Show measured difficulty instead of the estimate when there is enough data.
  Done when: tests pass and build passes.

### Phase 11: Ways to practise

- [x] **11.1 Practice modes**
  `/practice`: start a session of N questions chosen by mode: random from the whole bank, one or more specialties, high-ranking only (by the 10.4 score), a difficulty range, unanswered only, or previously wrong only. Show "3 of 10" progress and a summary at the end. Pure selection functions with tests.
  Done when: selection tests pass, and build and lint pass.

### Phase 12: Writing questions

- [x] **12.1 Write a question (submission form)**
  `/submit`: a form with every field in docs/question-format.md, a live preview, and the contributor confirmation checkbox (original work, released under CC BY-SA 4.0). Validate on client and server with the shared schema. Save to a `submissions` table (RLS: authors see their own; reviewers see all) with status pending / changes requested / accepted / rejected.
  Done when: build, lint and tests pass, and the migration is commented.

- [x] **12.2 Turn accepted submissions into pull requests**
  When a submission is ready, open a pull request adding the question file through the GitHub API. Needs a GitHub token or app from the owner: write setup steps in a doc and add to BLOCKERS.md.
  Done when: code and tests for building the file and PR are in place, and the owner steps are documented.

- [x] **12.3 My questions**
  `/my-questions`: the questions you have written, with their status (pending, changes requested, accepted, live), reviewer comments, and links to live questions with their stats. Link accepted question files back to their author's account.
  Done when: build, lint and tests pass.

### Phase 13: Review and quality control

- [x] **13.1 Report an error**
  A "Report an error" button on every question asks for a reason and, ideally, a source. Reports go into a `reports` table (RLS) and appear in the review queue.
  Done when: build passes and the migration is commented.

- [x] **13.2 Review queue**
  `/review` and `/review/[id]` for reviewers: pending submissions and error reports; approve, request changes or reject, with comments. Approving marks a question reviewed with a `last_reviewed` date (through a PR). Reviewer access enforced by role in RLS and in every Server Action.
  Done when: build, lint and tests pass.

- [x] **13.3 Trust levels**
  Reviewer status can be earned through accepted submissions and accurate error reports, on top of the owner's allowlist (D5). Admins can promote and demote people from the app.
  Done when: rules are pure functions with tests, and build passes.

- [x] **13.4 Automatic re-review**
  Questions past a set age since `last_reviewed` go back to the review queue. Error reports above a threshold take a question out of rotation until re-reviewed. Questions that stay low-rated after many ratings are flagged for rewrite or removal. Log the thresholds chosen in DECISIONS.md.
  Done when: rules are pure functions with tests, and build passes.

### Phase 14: Engineering and launch preparation

- [x] **14.1 Continuous integration**
  GitHub Actions workflow running the question validator, pytest, and `npm run build`, `lint` and `test` in `web/` on every push and pull request.
  Done when: the workflow file is valid and the commands match docs/STATUS.md.

- [x] **14.2 Database types and local database tests**
  Generate TypeScript types from the Supabase schema and use them in the client helpers. Set up the Supabase CLI so migrations and the SQL check scripts can run locally.
  Done when: types are generated and build passes; setup steps are documented.

- [x] **14.3 Automated accessibility check**
  Run an automated accessibility checker (for example axe) against the main pages and fix what it finds.
  Done when: no serious or critical issues remain.

- [x] **14.4 Deployment guide**
  `docs/SETUP-vercel.md`: beginner-friendly steps to deploy `web/` to Vercel (root directory, env vars, production redirect URLs in Supabase, Google redirect). Deploying is an owner step. Note that public launch still needs clinician review of the questions (CLAUDE.md).
  Done when: the guide exists and BLOCKERS.md mentions the owner step.

- [x] **14.5 Open decisions brief**
  `docs/OPEN-DECISIONS.md`: each open question in PLAN.md (next exam or country, MIT vs AGPL, reviewer bootstrap) and each "provisional, owner to confirm" item in DECISIONS.md, with options and a recommendation. Add to BLOCKERS.md.
  Done when: every open item is listed with a recommendation.

### Phase 15: Wrap up

- [x] **15.1 Check everything and update the status report**
  Run every check (validator, pytest, and build, lint and tests in `web/`), fix failures, and update docs/STATUS.md and README.md.
  Done when: all checks pass (or failures are in BLOCKERS.md) and STATUS.md is current.

- [x] **15.2 Add tasks that remain**
  Re-read PLAN.md and add any new follow-up work as plain bullets in the Parked section below, NOT as `- [ ]` lines. Then tick this task.
  Done when: Parked section is updated.

### Phase 16: Open bank: no review step, community editing and voting (owner requests, 17 Nov 2026)

The owner's new direction: questions go straight into the bank. Bad questions get fixed by people editing them, or sink as they're downvoted. There is no review step.

- [x] **16.1 Record the new model and remove the review step**
  Update PLAN.md, DECISIONS.md and the design docs: no reviewed/unreviewed distinction, no clinical sign-off gate, quality comes from community edits and ratings. Remove the "Reviewed / Not reviewed" tags, the accept/reject/request-changes flow, "Mark as clinically reviewed", the review-due and contributor/reviewer trust logic, and the parts of the review queue and admin pages that only serve them. Decide and log what stays: error reports probably become flags that count against a question, and an admin/moderator role probably stays for abuse and spam. The `status` and `last_reviewed` fields in question files: make them optional in the schema and validator (keep existing files valid). Note: `.claude/CLAUDE.md` still says every question must carry `status: draft-needs-clinical-review` and nothing is publishable before clinician review; only the owner can change that file, so log it in BLOCKERS.md and keep following it for any question Claude writes until it changes.
  Done when: no review-gate UI or logic remains (grep), the docs describe the new model, and all checks pass.

- [x] **16.2 Questions go straight into the bank**
  A question written on the site is live immediately for everyone: store it in the database and show it alongside the file-based questions everywhere (practice, topics, question pages, progress, search by id). Keep the repository in sync by exporting site questions to `questions/` (a pull request through the GitHub API, or a script the owner runs), so the bank stays forkable. Log the design in DECISIONS.md.
  Done when: a newly written question appears in practice and topic pages without a rebuild, tests cover merging the two sources, and all checks pass.

- [x] **16.3 Anyone can edit a question, with history**
  Signed-in users can edit any question (stem, options, answer, explanation, references, tags). Every edit is saved as a new version with who made it and when; anyone can see the history and an admin can revert. Edits go live immediately. Add basic rate limits to slow vandalism.
  Done when: edit, history and revert work, RLS migration and SQL checks cover them, and all checks pass.

- [x] **16.4 Progressive downvoting**
  Use ratings (and error-report flags) so poor questions sink: rank practice and topic lists by quality, show low-ranked questions less often, and hide questions that stay very low after enough ratings (with a way for admins to restore them). Pure ranking functions with tests first. Log the thresholds in DECISIONS.md.
  Done when: ranking and hiding rules are tested, used in practice selection and topic lists, and all checks pass.

- [x] **16.5 Write a question: optional fields and anonymous posting**
  In the Write a question form: "Main topic" can be left unselected (the question keeps its other tags; if it has none at all, tag it `general`); "Exam" and "Location" can be left unselected (update the schema and validator so they're optional). Replace "Credit me as" with a choice: "Credit my username" or "Post anonymously". Add a username setting to the profile (the `display_name` column) so there's a username to credit.
  Done when: each optional field can be left empty and still saves, anonymous questions show no name, the schema change is covered by validator tests, and all checks pass.

- [x] **16.6 Options shown in alphabetical order**
  Show every question's options sorted alphabetically by their text (letters A to E assigned after sorting, with the correct answer kept), and add a note to the Write a question form saying options will be shown in alphabetical order. Decide and log whether existing question files are re-lettered or sorted only when displayed.
  Done when: tests show the answer stays correct after sorting, the form shows the note, and all checks pass.

- [x] **16.7 Edit right after answering**
  After finishing a question, show an "Edit question" button. In the rating panel, put an "Edit question" link beside "The question was unclear" and an "Edit explanation" link beside "The explanation wasn't helpful", each opening the editor from 16.3 at the right section.
  Done when: the links open the editor at the right place, and build, lint and tests pass.

- [x] **16.8 One image per question**
  In Write a question (and the editor from 16.3), add a small "Upload image" button below the stem box. One image per question, shown just below the stem on the question page (and in the live preview), with a required short text description for screen readers. Modest size limit: 1 MB, JPEG, PNG or WebP only. Store it in Supabase Storage (a public bucket, uploads only by signed-in users, with RLS), and record its path in the question (optional `image` field, added to the schema and validator). Allow removing or replacing it.
  Done when: upload, display, replace and remove work, oversized or wrong-type files are refused with a clear message, the schema change has validator tests, and all checks pass.

- [x] **16.9 Check everything and add tasks that remain**
  Run every check, update docs/STATUS.md, README.md and CONTRIBUTING.md for the new model, then add any follow-up work as plain bullets in Parked (NOT as `- [ ]` lines). Then tick this task.
  Done when: all checks pass (or failures are in BLOCKERS.md) and Parked is updated.

### Phase 17: Beta readiness (owner request, 17 Nov 2026)

Goal: a small, invite-only beta. Code changes are tasks below; steps only the owner can do are collected in a checklist (17.6) and BLOCKERS.md.

- [x] **17.1 Privacy notice**
  Add a public `/privacy` page (add it to `isPublicPath` with tests) in plain English: what's stored (email, username, answers, ratings, difficulty votes, error reports, questions and edits, uploaded images), why, where (Supabase, in the region the owner chose), what's public (questions, edit history names, totals), how long it's kept, and how to ask for a copy or deletion. The contact address comes from a `NEXT_PUBLIC_CONTACT_EMAIL` setting (placeholder in `.env.example`; add to BLOCKERS.md for the owner to set). Make no legal claims beyond what the site actually does. Link it from the footer, the login/sign-up page and the Account page.
  Done when: the page renders logged out, links work, tests pass, and the owner step is in BLOCKERS.md.

- [x] **17.2 Community-written disclaimer**
  Say clearly, on the landing page, in the footer and once on each question page (small, not a banner), that questions are written and edited by the community, may contain errors, and are a study aid, not clinical advice. Keep it short and consistent everywhere.
  Done when: the wording appears in all three places and build, lint and tests pass.

- [x] **17.3 Account deletion request**
  On the Account page, add a "Delete my account" section that explains what happens (account, answers and ratings removed; questions and edits stay in the bank, shown as "A user" or "Anonymous") and lets the user ask for deletion by email to the contact address. Log in DECISIONS.md that self-service deletion is parked.
  Done when: the section shows the right contact and wording, and build and lint pass.

- [x] **17.4 Email sender (SMTP) guide**
  Add a step to `docs/SETUP-supabase.md` for setting up a proper email sender (Supabase Authentication SMTP settings, with any provider the owner chooses), explaining why the built-in sender isn't enough for real sign-ups. Add it to BLOCKERS.md as an owner step.
  Done when: the guide has clear numbered steps and BLOCKERS.md lists it.

- [x] **17.5 Manifesto suggestions**
  The owner is editing `web/content/manifesto.md` themselves, so don't change it. Instead, write `docs/manifesto-notes.md` listing what needs attention before strangers read it: the unfinished sentence, wording that still refers to review, and claims about other question banks. Offer suggested replacement wording the owner can copy, factual and fair.
  Done when: the notes file exists and lists every issue with a suggestion.

- [x] **17.6 Beta launch checklist**
  Write `docs/BETA-CHECKLIST.md`: a short, ordered list of the owner's steps before inviting testers, each with a link to the relevant guide. Run migrations 0009–0011 and `rls_check.sql`; click through the site signed in; finish the manifesto; set the contact email; set up the email sender; change the confirmation email template; deploy with `docs/SETUP-vercel.md` and set the Site URL; how to keep an eye on the Moderation page and restore vandalised questions. Also list what's fine to leave for later.
  Done when: the checklist exists, every link resolves, and BLOCKERS.md points to it.

- [x] **17.7 Check everything and add tasks that remain**
  Run every check (validator, pytest, lint, type-check, tests, build, a11y), update docs/STATUS.md and README.md, then add any follow-up work as plain bullets in Parked (NOT as `- [ ]` lines). Then tick this task.
  Done when: all checks pass (or failures are in BLOCKERS.md) and Parked is updated.

### Phase 18: Owner requests: practice, explanations and answer statistics (added 18 Nov 2026)

- [x] **18.1 Start button at the top of Practise**
  On `/practice`, put a "Start" button directly below "Pick what you want to work on, or just press Start for 10 random questions." Keep the existing Start button at the bottom of the options. The top button starts with whatever is currently selected (10 random questions if nothing is chosen), exactly like the bottom one. Check that both work on mobile and with the keyboard.
  Done when: both buttons start a session with the same settings, and build, lint and tests pass.

- [x] **18.2 Refer to answers by placeholder in explanations**
  Options are re-ordered alphabetically (16.6), so an explanation that says "Answer A is wrong" can point to the wrong option once letters change. Add placeholders in the explanation text that are replaced with the displayed letter when the question is shown: `\correct` for the correct answer and `\answer1`…`\answer5` (or similar; pick a clear, documented syntax and log it in DECISIONS.md) referring to options by a stable identity rather than by displayed letter. Replace them everywhere explanations are rendered (question page, submit preview, history). Validate them: the validator (`scripts/validate_questions.py`) and the submit form should reject placeholders that point to an option that doesn't exist. Update the format docs and CONTRIBUTING.md, and convert existing questions whose explanations name letters.
  On the Write a question form, pre-fill the explanation box with a template such as "Answer \correct is correct because ______" followed by one "Answer \answerN is wrong because ______" line per wrong option, updating sensibly when options are added or removed (don't overwrite text the user has already typed).
  Done when: placeholders render as the right letters after re-ordering, invalid placeholders are rejected, the template pre-fills, tests cover the replacement and validation, and all checks pass.

- [x] **18.3 Show how others answered after answering**
  After a question is answered, keep the current correct/incorrect highlighting and add a shaded bar inside each option that fills to the percentage of respondents who chose it, with the percentage shown as text (so it doesn't rely on colour alone). Use the existing `attempts` data (`chosen`), counting first attempts only, as `question_stats()` does; add a per-option count (a new function or an extension of `question_stats()` in a new migration, added to BLOCKERS.md for the owner to run). Hide the bars, or show "Not enough answers yet", below a small minimum number of responses. Check how stored letters map to options after alphabetical re-ordering and after edits that change option text; if old answers can be misattributed, store something stable or reset counts on such edits, and log the choice in DECISIONS.md.
  Done when: bars show correct percentages (tests for the counting), work in both themes and on mobile, axe reports no serious issues, and the migration is in BLOCKERS.md.

- [x] **18.4 Check everything and add tasks that remain**
  Run every check (validator, pytest, lint, type-check, tests, build, a11y), update docs/STATUS.md, then add any follow-up work as plain bullets in Parked (NOT as `- [ ]` lines). Then tick this task.
  Done when: all checks pass (or failures are in BLOCKERS.md) and Parked is updated.

### Phase 19: Owner request: minor edits (added 18 Nov 2026)

- [x] **19.1 "Minor edit" option when editing a question**
  On the edit form, add a "Minor edit" checkbox (for typos, wording and formatting) next to "What did you change?". When it's ticked, the summary becomes optional, and the history shows the version as a minor edit (store a flag on the version, for example a `minor` column on `question_versions` in a new migration, added to BLOCKERS.md for the owner to run; show it on the History page).
  A minor edit must not reset the "how others answered" percentages. Answers are counted by option text (18.3), so a minor edit that rewords an option would otherwise start that option from zero. Make counts follow the option through a minor edit, for example by recording old text → new text for each option, matched by its letter on the form, and having `answer_choice_counts` count both. A normal (not minor) edit keeps today's behaviour: a reworded option starts again.
  Decide and log in DECISIONS.md what a minor edit may not do. Suggested: it can't change which option is correct, or add or remove options (the form unticks the box, or the save is refused with a clear message). Admins can still revert misuse through History as today.
  Done when: minor edits save without a summary, are marked in the history, keep the percentages (tests for the counting across a minor edit and a normal one), the RLS checks cover the new migration, and all checks pass.

- [x] **19.2 Number the options 1 to 5 in the question editor**
  On the Write a question and edit forms, label the option boxes "Option 1" to "Option 5" instead of A to E (and the "Correct" radios to match). Letters only mean something once options are sorted alphabetically, so showing "Option A" in the editor and a different letter in the preview is confusing. Keep letters in the preview, on question pages and in the question files.
  Update the explanation placeholders to match: in the editor, writers refer to options as `\answer1` to `\answer5` (by box number); `\correct` stays. Decide how this maps to storage and log it in DECISIONS.md. Suggested: on save, convert `\answerN` to the letter-based `\answerX` the files already use (so the stored format, validator and existing questions don't change), and convert back to numbers when a question is loaded into the edit form. Update the explanation template, the help text under the explanation box, the validation messages, the format docs and CONTRIBUTING.md (which should say the files use letters and the website editor uses numbers). If 19.1 matches options "by their letter on the form", match by box number instead.
  Done when: the editor shows numbers, the preview and question pages show letters, placeholders typed with numbers show the right letters after sorting (tests cover the conversion both ways, including editing an existing question), and all checks pass.

- [x] **19.3 Make reference title and publisher optional**
  On the Write a question and edit forms, make "Title" and "Publisher" optional (labelled as such), so a writer can, for example, just paste a link. A reference still needs something that identifies it. Suggested rule: at least a title or a link (a publisher or year alone isn't enough), and a completely empty row is ignored, as now. Decide and log it in DECISIONS.md.
  Change this everywhere it's enforced: `schema/question.schema.json` (drop `required: ["title", "publisher"]`, add the "title or url" rule, for example with `anyOf`), the form checks in `lib/submissions/build.ts` ("Each reference needs a title and a publisher"), `buildQuestion` (which currently drops references without both), the Python validator if it has its own checks, and the Reference type (make `title` and `publisher` optional). Update how references are shown on the question page and in the preview so a missing part reads cleanly (for example the link itself as the text when there's no title, and no empty brackets when there's no publisher or year). Keep the `needs-reference` tag behaviour: a question with no usable reference still gets it. Update the format docs, the template comments and CONTRIBUTING.md. Existing questions stay valid.
  Done when: a reference with only a title, or only a link, saves and displays well, an empty or year-only reference is rejected or ignored as decided, tests cover the schema, validator and form rules, and all checks pass.

- [x] **19.4 Uploaded image looks stretched in the uploader**
  After uploading an image on the Write a question or edit form, the thumbnail in the uploader is stretched, though it looks right in the preview and on the question page. Likely cause: in `web/app/submit/ImageUpload.tsx` the `<img className="question-image">` sits inside `.stack` (a flex column, which stretches children to full width) while `.question-image` caps the height at 28rem, so the aspect ratio breaks. Fix so the image keeps its proportions (for example `align-self: flex-start` on the image, or `object-fit: contain`, without changing how it looks on the question page). Check with a tall image, a wide image and a small image, on phone and desktop.
  Done when: the uploader shows images undistorted in all those cases, the preview and question page are unchanged, and build and lint pass.

- [x] **19.5 Check everything and add tasks that remain**
  Run every check (validator, pytest, lint, type-check, tests, build, a11y), update docs/STATUS.md, then add any follow-up work as new `- [ ]` tasks under "Follow-ups" (see "How to use this list"). Then tick this task.
  Done when: all checks pass (or failures are in BLOCKERS.md) and follow-ups are added as tasks.

### Phase 20: Owner request: community tags instead of fixed topics (added 18 Nov 2026)

Goal: like Stack Exchange, questions carry tags chosen by their writers and editors, and the community's usage decides which tags matter. Specialties such as paediatrics stay, but as ordinary tags. Today `TOPICS` in `web/lib/questions/topics.ts` is a fixed list of 12 specialties that drives the editor's "Main topic" dropdown, the Topics page, the Practise topic boxes and progress-by-topic. Existing tags (e.g. `cardiovascular`, `paediatrics`) are kept as they are; don't rename them without logging why.

- [x] **20.1 One tags field in the question editor**
  Replace "Main topic" and "More tags" with a single Tags field: type to add tags, with suggestions from tags already in the bank (most used first, with counts), and the option to create a new one. Show chosen tags as removable chips; it must work with the keyboard, screen readers and on phones. Keep tag rules (lower-case kebab-case, normalised as today, no duplicates) and set a sensible limit (for example 1 to 5 tags; log the choice). Keep the `needs-reference` tag automatic rather than user-chosen, and decide what replaces the `general` fallback tag (for example requiring at least one tag). Editing an existing question shows its current tags.
  Done when: writing and editing use the new field, suggestions come from real tag counts, tests cover tag parsing and limits, and all checks pass.

- [x] **20.2 Tag counts and a tags page**
  Work out tag counts from the whole bank (question files plus site questions, visible questions only) in one place. Add a page listing every tag with its number of questions, sorted by use, with a filter box (like Stack Exchange's Tags page). Every tag links to its question list, which must work for any tag, not only the old topics (today `/topics/[tag]` may only know the fixed list). Give tags a readable label (for example "emergency-medicine" shown as "Emergency medicine").
  Done when: any tag has a working page, counts are right (tests), and the page works on mobile.

- [x] **20.3 Topics page: featured specialties plus top tags**
  Make the Topics page two sections: **Specialties**, a short hand-picked list of featured tags (the current `TOPICS` list kept as "featured", for example paediatrics, cardiovascular), and **Top tags**, the most-used other tags, worked out from the counts, so tags the community starts using appear without code changes. Use the same featured-plus-top-tags choice on the Practise form's topic boxes, and decide what progress-by-topic (`lib/progress/summary.ts`) should group by. Link to the full tags page from both. Log the size of the top-tags list and any minimum count in DECISIONS.md.
  Done when: both sections show with counts, a new tag used often enough appears under Top tags (test), Practise can start a session from any of them, and all checks pass.

- [x] **20.4 Check everything and add tasks that remain**
  Run every check (validator, pytest, lint, type-check, tests, build, a11y), update docs/STATUS.md, the format docs and CONTRIBUTING.md for tags, then add any follow-up work as new `- [ ]` tasks under "Follow-ups" (see "How to use this list"), for example tag synonyms and merging, tag descriptions, and following tags. Then tick this task.
  Done when: all checks pass (or failures are in BLOCKERS.md) and follow-ups are added as tasks.

### Phase 21: Owner decisions of 28 Nov 2026: AGPL code licence, a name policy, image credits and email-only login

Goal: the owner has chosen AGPL-3.0 for the code (D1 in `docs/OPEN-DECISIONS.md`) and confirmed CC BY-SA 4.0 for the questions (D2). They also want the name "LibreMedicine" (and the logo) kept for the official project: forks are welcome under another name. And every image in a question must carry what its licence requires, so images (for example from Wikimedia Commons) can be used lawfully.

- [x] **21.1 Switch the code licence to AGPL-3.0**
  Replace `LICENSE` with the official AGPL-3.0 text, copied unchanged from https://www.gnu.org/licenses/agpl-3.0.txt (never retype it from memory; if you can't fetch it, add a BLOCKERS.md line with the exact steps). Put the copyright line ("LibreMedicine contributors") in a short notice in README, not inside the licence text. Use **AGPL-3.0-or-later** (the owner's choice, 28 Nov 2026): the README notice says "version 3 of the License, or (at your option) any later version", as the GNU "How to Apply" instructions show. Add the matching `"license": "AGPL-3.0-or-later"` field to `web/package.json` (don't hand-edit package-lock.json). Update every place that says MIT or "provisional": README.md (Licences section), `web/app/licences/page.tsx`, PLAN.md (Licensing section), `docs/STATUS.md` and CRASHCOURSE.md. (`docs/OPEN-DECISIONS.md`, DECISIONS.md D1, BLOCKERS.md and PLAN.md's Open questions were already updated on 28 Nov 2026.) Add a line to CONTRIBUTING.md saying code contributions are under the same licence. AGPL expects people using the site to be able to get its source: add a "Source code" link on the `/licences` page (already linked from every page's footer), pointing at the public repository, https://github.com/jfbeda/LibreMedicine (made public by the owner on 28 Nov 2026). Don't add a separate footer link; the owner wants the footer kept clean. Also tick off "make the repository public" wherever `docs/BETA-CHECKLIST.md` and `docs/STATUS.md` list it.
  Done when: `grep -rw MIT` (excluding node_modules, .next and git history) finds no claim that the code is MIT, nothing calls the code licence provisional, the licences page and README say AGPL-3.0, and lint, build and a11y pass.

- [x] **21.2 Name and logo policy for "LibreMedicine"**
  Add a short section, "The LibreMedicine name and logo", to the `/licences` page and README. In plain English: the licences cover the code and questions, not the name or logo; anyone may fork, but a fork must use a different name and logo and must not suggest it is the official project; factual mentions such as "based on LibreMedicine" are fine. AGPL-3.0 section 7(e) lets a licensor decline trademark rights for trade names, so also state the policy as an additional term next to the licence notice in README (not by editing the licence text). Log the wording in DECISIONS.md. Don't register a trade mark or add a blocker for it: the owner has decided not to for now (it's in Parked).
  Done when: the policy is on `/licences` and in README, and lint, build and a11y pass.

- [x] **21.3 Image credits and licences**
  Today a question's `image` holds only `url` and `alt`, so there's nowhere to record who made an image or under what licence. Add the fields CC licences require (Creative Commons' "title, author, source, licence" practice, plus whether it was changed). When adding an image, the writer picks one of two routes:
  - **"I made this image myself".** They must confirm it's their own work and that they release it under CC BY-SA 4.0, like the question (they keep the copyright, credited to their username, or "Anonymous" if they chose that). Store the source as own work, licence `CC-BY-SA-4.0`, and the author.
  - **"It's someone else's image".** Required: author (the creator's name as the source gives it), source link (an `https://` page for the image, for example its Wikimedia Commons file page, not just the image file) and licence, chosen from a fixed list of licences that allow reuse and changes: public domain, CC0, CC BY and CC BY-SA (versions 2.0, 2.5, 3.0 and 4.0). Optional: the image's title, and a "changes I made" field (for example "cropped, arrows added"), which CC 4.0 asks you to state. Don't offer non-commercial (NC), no-derivatives (ND), "all rights reserved", "found on Google" or "not sure"; say in one short sentence why such images can't be used. Leave out GFDL-only images (its attribution rules are awkward); log that.
  Both routes need a patient-privacy confirmation: the image doesn't show anything that could identify a patient (face, name, hospital number, dates, distinctive tattoos), or the patient has given written consent for open publication. Also remove hidden metadata (EXIF, including GPS location from phone photos) from uploads, for example by re-encoding in the browser before upload; check with a real phone photo, and log the method.
  Show a short credit line under the image on the question page and in the submit preview, for example "Image: Jane Doe, CC BY-SA 4.0, via Wikimedia Commons (cropped)", linking to the source and the licence. Keep it small and quiet, but readable and accessible.
  As this changes the question format, update together: `schema/question.schema.json`, `scripts/validate_questions.py` and its tests, `web/lib/submissions/build.ts` (and `submissionProblems`), `web/lib/images/image.ts`, `web/app/submit/ImageUpload.tsx` and `SubmitForm.tsx`, `web/app/questions/[id]/page.tsx`, `docs/question-format.md`, `questions/_template.md`, CONTRIBUTING.md (a short "Using images" section: where to find free images, and to take them from Wikimedia Commons, not English Wikipedia, which also hosts fair-use images that can't be reused) and the `/licences` page (images may carry their own licences, shown with each image). The new fields are required whenever `image` is present. No question file has an image today; if any site question in the database has one, make sure it still loads (for example by treating it as "credit missing" and showing a note asking editors to add it) rather than breaking the page, and log the approach.
  **Old files must not stay public (owner's decision).** Today a replaced or removed image stays in the public `question-images` bucket, reachable by its link (16.8). When the writer replaces or removes an image, delete the old file from storage once the save succeeds, not when they click Replace or Remove: if they abandon an edit, the live question must keep its image. An image uploaded during the same form visit and then replaced can be deleted at once. Users can only delete in their own folder, so an editor replacing someone else's image needs another route, for example a storage policy or database function (in the same new migration as below) that lets a signed-in user delete a file no current question uses. Don't add a service-role key to the app. Log the choice. An image uploaded on a form that's then abandoned can't be deleted reliably; log that gap and keep the existing "clean up unused images" item in Parked. Let admins remove an image from any question: a "Remove image" action on the Moderation page or the question's History that saves a new version without the image and deletes the file (needs a storage policy allowing admins to delete anywhere: a new migration with the next free number, `rls_check.sql` checks and a BLOCKERS.md line for the owner to run it). Note that old versions in History still name the deleted file; show "image removed" there instead of a broken image.
  Done when: an image can't be saved without full credit and the privacy confirmation, both routes work on phone and desktop with the keyboard and a screen reader, credits show under images, uploads have no EXIF data, replacing or removing an image deletes the old file, admins can remove any question's image, tests cover the new rules (TypeScript and Python), and all checks pass.

- [x] **21.4 Email-only login: hide "Continue with Google" behind a setting**
  The owner chose email and password login only, for now (D3). Today `web/app/login/LoginForm.tsx` always shows "Continue with Google", and Google isn't set up in Supabase, so the button fails ("Google sign-in couldn't start"). Show the Google button, its divider and any "or your Google account" wording only when a setting is on, for example `NEXT_PUBLIC_GOOGLE_LOGIN=true` (log the name), and make `signInWithGoogle` in `web/app/login/actions.ts` refuse when it's off. Off when unset, so it degrades gracefully like the other optional settings. Update the login page intro (`web/app/login/page.tsx`), the privacy page's Google mentions (`web/app/privacy/page.tsx`: say Google is only used if it's offered, or show those lines only when it's on), `web/.env.example` if there is one, and step 4 of `docs/SETUP-supabase.md` (add "then set the setting to true"). Keep the Google code so switching on later needs no code change.
  Done when: with the setting unset, the login and privacy pages don't offer or promise Google sign-in (check on phone and desktop); with it set to true, the button shows as before; a test covers the setting; and lint, build and a11y pass.

- [x] **21.5 Anyone signed in can restore an old version**
  Owner's decision (28 Nov 2026), changing 16.3: like Wikipedia, the community undoes vandalism itself. Today only admins see "Restore this version" on `/questions/[id]/history`, and `revert_question()` (migration 0009) is admin-only. Let any signed-in user restore a version. A restore saves a new version (nothing is lost), credits the person restoring in History, asks for a short summary (prefilled, for example "Restored the version from 3 Dec 2026"), and counts towards the 30-saves-an-hour limit. Hiding a question stays admin-only. Change it in the database, not only the UI: a new migration with the next free number (don't edit 0009), checks in `supabase/tests/rls_check.sql` (a normal user can restore, the rate limit applies, a logged-out user can't), `web/lib/supabase/database.types.ts`, and a BLOCKERS.md line for the owner to run the migration and `rls_check.sql`. Before the migration runs, keep the button admin-only so nothing breaks. Update `docs/BETA-CHECKLIST.md` (undoing vandalism) and the privacy or help wording if it says only admins can restore.
  Done when: a signed-in non-admin can restore a version (database checks written, app tests pass), the History page shows who restored it, and lint, build and a11y pass.

- [x] **21.6 Check everything and add tasks that remain**
  Run every check (validator, pytest, lint, type-check, tests, build, a11y), update docs/STATUS.md, then add any follow-up work as new `- [ ]` tasks under "Follow-ups" (see "How to use this list"). Then tick this task.
  Done when: all checks pass (or failures are in BLOCKERS.md) and follow-ups are added as tasks.

### Follow-ups

Follow-up work found by "Check everything" tasks (see "How to use this list"). The first two were moved here from Parked by the owner on 28 Nov 2026.

- [x] **20.5 "Practise this tag" from any tag page**
  Practise only offers Specialties and Top tags as checkboxes, so a rarer tag (for example `bronchiolitis`) can be browsed at `/topics/[tag]` but not practised. Add a "Practise these questions" button to `web/app/topics/[tag]/page.tsx` linking to `/practice?tag=<tag>`. In `web/app/practice/page.tsx`, read the `tag` search parameter (inside `<Suspense>`, as the page is otherwise static) and pass it to `PracticeForm`. If the tag isn't in either group, show it as an extra ticked checkbox at the top of the Topics box ("From the tag page"). If it is, tick its existing box. `startPractice` already accepts any tag in the bank (20.3).
  Done when: from any tag page, one tap leads to Practise with that tag ticked, starting a session gives only questions with that tag (test for the parameter handling), and lint, build and a11y pass.

- [x] **20.6 Tag synonyms and merging (admins)**
  As tags grow, duplicates will appear (`af` and `atrial-fibrillation`, `uti` and `urinary-tract-infection`). Let admins merge one tag into another from the Moderation page: a new migration with the next free number adds a `tag_synonyms` table (`from_tag` primary key, `to_tag`, `created_by`, `created_at`; only admins can write, anyone can read) and an admin-only `merge_tag(from, to)` function that saves a new version of each affected site or file question through the same path as `save_question` (summary "Merged tag x into y", not counted against the admin's 30-saves limit). The editor's suggestions and `cleanTags` (`web/lib/questions/tags.ts`) should then map a synonym to its target as you type ("af → atrial-fibrillation"). Add `rls_check.sql` checks, update `database.types.ts` and add a BLOCKERS.md line for the owner to run the migration. Log how question files are handled: they change only when `npm run export-questions` runs, so a merged tag may linger in `questions/` until then.
  Done when: an admin can merge a tag, the affected questions show the new tag and a History entry, typing the old tag in the editor suggests the new one, there are database checks and unit tests, and lint, build and a11y pass.

- [x] **20.7 Tag descriptions**
  Like Stack Exchange's tag wikis: a short plain-English description per tag (up to 300 characters, for example "Questions on recognising and managing atrial fibrillation, including anticoagulation"), shown at the top of `/topics/[tag]`, on the Tags page cards and under each suggestion in the editor's Tags box. Anyone signed in can edit a description and every version is kept, as with questions. That needs a new migration (`tag_descriptions` with history, rate-limited like `save_question`), `rls_check.sql` checks, `database.types.ts` and a BLOCKERS.md line. Keep it optional: tags with no description show nothing extra, and the app must still work before the migration runs. Descriptions are CC BY-SA 4.0 like questions; say so next to the edit box.
  Done when: a description can be written and edited with history, it shows in the three places, the app works without the migration, and tests, lint, build and a11y pass.

- [x] **20.8 Follow tags**
  Let a signed-in user follow tags (a "Follow" toggle on `/topics/[tag]` and on Tags page cards) and see them first on Practise as a "Your tags" group above Specialties, ticked by default. Needs a new migration (`tag_follows`: `user_id`, `tag`, private to the user, like `attempts`), `rls_check.sql` checks, `database.types.ts` and a BLOCKERS.md line. Add a "Your tags" section to the Account or Progress page to manage them. Without the migration, hide the toggle (degrade gracefully).
  Done when: following and unfollowing works and persists, Practise shows followed tags first, other users can't read someone's follows (database check), and tests, lint, build and a11y pass.

- [x] **20.9 Progress for any tag**
  Progress is grouped by featured specialty (20.3). Add an optional "Your tags" table to `/progress`: the 10 tags (other than featured and automatic ones) you've answered most questions in, with answered, correct and accuracy, using `topicProgress` in `web/lib/progress/summary.ts`. Only include a tag once you've answered at least 3 of its questions, so the numbers mean something. Log the threshold.
  Done when: the table appears once there's enough data, the numbers match the attempts (unit tests), it works on a phone without sideways scrolling, and lint, build and a11y pass.

- [x] **22.1 Stop simultaneous edits overwriting each other**
  Today, if two people open the same question's edit page and both save, the second save silently replaces the first, and a minor edit is compared with whichever version is live, not the one the editor started from (known limit in DECISIONS.md, 19.1). Pass the version an edit started from (for example the latest `question_versions` id or number, in a hidden form field) to `save_question()`, and have the database refuse the save if a newer version exists. Change it in a new migration with the next free number (don't edit old ones; keep the existing arguments working with defaults, as 0013 did), add checks to `supabase/tests/rls_check.sql`, update `web/lib/supabase/database.types.ts`, and add a BLOCKERS.md line for the owner to run it. On a refused save, keep everything the person typed and explain plainly that someone else saved first, with a link to History to see their change; let them reload the latest version (warning that this discards their changes) or copy their text first. Questions from the files that have no database version yet count as version 0. Restoring a version (21.5) should follow the same rule. Before the migration runs, saving must work as it does today.
  Done when: a save from an out-of-date edit page is refused with that message and nothing typed is lost (app tests for the form logic, database checks written), normal saves are unaffected, and lint, build and a11y pass.

- [x] **22.2 Reverting a minor edit also moves the answer counts back**
  A minor edit records option renames (old text → new text) so earlier answers follow the reworded option (19.1, `followRenames` in `web/lib/questions/distribution.ts`). When a version is restored (by an admin today, by anyone after 21.5), no renames are recorded, so answers given between the minor edit and the restore stay with the edited text and drop out of the bars. When restoring, work out the reverse renames between the version being replaced and the restored version (only where options correspond box by box and the option count is the same, as the minor-edit rules require), record them on the new version, and let the counting follow them. Change the database in a new migration if `revert_question()` must store them (next free number; `rls_check.sql` checks; BLOCKERS.md line), or in the app if it can be done there. Add unit tests covering: answers before the edit, between the edit and the restore, and after the restore all count towards the restored text.
  Done when: after restoring the version before a minor edit, the "how others answered" bars count all three groups of answers correctly (tests), normal edits and restores of normal edits behave as before, and all checks pass.

- [x] **21.7 Export: don't write question files that would fail the validator**
  `web/scripts/export-questions.mjs` copies every `bank_questions` row into `questions/` without checking it against the schema. A site question saved before image credits (21.3) has an image with only `url` and `alt`, so its exported file would fail `validate_questions.py` and CI. Before writing each file, check the content with the shared schema (as `lib/questions/load.ts` does). Skip a failing question with a clear line naming it and the problems ("Skipped x: image needs source, author, licence; add the credit on the site"), and finish with a count of skipped questions. Don't change what's in the database.
  Done when: exporting a bank with one credit-less image writes every other question and names the skipped one (a test with a fake row), and the validator passes on the result.

- [x] **21.8 Moderation: list images that need a credit**
  Site questions whose image was saved before credits load with "credit missing" (21.3, `withLegacyImage` in `lib/questions/merge.ts`), but nothing lists them. Add a short section to `/moderation`, "Images without a credit", listing each such question with links to the question and its edit page, so admins (or anyone they ask) can add the credit or remove the image. Hide the section when there are none.
  Done when: a question with a credit-less image appears in the list (test of the selection logic), the section is hidden when there are none, and lint, build and a11y pass.

### Phase 23: Owner requests (added 29 Nov 2026)

- [x] **23.1 Answer checking is slow: make it fast**
  The owner finds that checking an answer takes a noticeably long time. `submitAnswer` in `web/app/questions/[id]/actions.ts` runs about six database calls one after another (insert the attempt, then versions and renames, answer counts, ratings, difficulty votes), and line 70 calls `getDifficultyData(await getAllQuestions())`, which replays the Elo difficulty over every attempt in the bank on every answer (see the Parked item about moving that replay to a scheduled job). First measure where the time goes (log timings per step locally, and on the live site if you can), then fix the biggest causes. For example: show right or wrong at once from the question data and load the extras (answer bars, rating and difficulty prompts) afterwards; run independent queries together with `Promise.all`; and stop the full Elo replay on the answer path (only the "how hard was this?" prompt needs it, and that can be worked out more cheaply, or cached). The hosting region is already sorted: the Supabase project is in Frankfurt, and on 29 Nov 2026 the owner set the Vercel function region to Frankfurt (`fra1`) in the Vercel settings to match. Don't change it or add a `vercel.json` region; just note it in docs/SETUP-vercel.md (keep functions in the same region as Supabase). Record before and after timings in DECISIONS.md.
  Done when: right or wrong shows without waiting for the extras, the full Elo replay no longer runs on every answer, timings before and after are logged, behaviour is otherwise unchanged (tests), and lint, build and a11y pass.

- [x] **23.2 Replace "Specialties" with ordinary tags everywhere**
  The owner wants no separate list of specialties: people just tag questions with the specialty (for example `paediatrics`) like any other tag. Remove the featured list (`TOPICS` in `web/lib/questions/topics.ts`, kept as "featured" in 20.3) and every place it's used: the Topics page's **Specialties** section (keep one list of tags, most used first, linking to the full tags page; consider merging the Topics and Tags pages if they become the same thing, and keep old links working), the Practise form's Specialties group (show **Your tags** and then the most-used tags, with a filter box or a "more tags" link so any tag can be chosen), and progress by topic in `lib/progress/summary.ts` (group by the most-answered tags instead; fold in or adjust 20.9's "Your tags" table so the two don't duplicate each other). Keep the existing tags on questions as they are. Search the code and docs (CONTRIBUTING.md, `docs/question-format.md`, CRASHCOURSE.md, the help or about pages) for "specialty", "specialties" and "featured", and update them. Log what replaced each use.
  Done when: no page shows a Specialties section or depends on a fixed list, Practise and Progress work from tags alone (tests), old `/topics/...` links still work, and lint, build and a11y pass.

- [x] **23.3 "All of these tags" or "any of these tags" on Practise**
  When several tags are ticked on Practise, a session today includes questions with any of them (OR). Add a clear toggle beside the tag boxes: **Any of these tags** (OR, the default, as today) or **All of these tags** (AND: only questions carrying every ticked tag). Use plain words rather than "AND/OR", and make it a proper radio group that works with the keyboard and screen readers. Pass the choice through `startPractice` and apply it where questions are picked. If an "all" selection matches no questions, say so before starting and suggest switching to "any". Show how many questions match the current choice if that's cheap to work out. Keep the choice in the URL (for example `&match=all`) so a practise link can be shared.
  Done when: both modes pick the right questions (unit tests, including a no-match case), the toggle is accessible, and lint, build and a11y pass.

- [x] **23.4 A new logo: a stylised "LM"**
  The owner doesn't like the current logo (the snake). Design a simple monogram: a stylised L and M joined, for example the M's first stroke doubling as the L's upright, or the L's foot running into the M. Draw two or three variants as inline SVG, pick the clearest, and log the choice and the other variants in DECISIONS.md (keep them in `docs/design/` so the owner can switch). It must read clearly at favicon size (16 and 32 px), in light and dark mode, and in a single colour; use the site's existing accent colour. Replace it in `web/components/Logo.tsx`, `web/app/icon.svg` (the favicon) and anywhere else it appears (`SiteHeader.tsx`, `globals.css`; check `/licences`, where the name and logo policy mentions it). Remove any wording that describes the old logo (for example "snake", "Asclepius").
  Done when: the new logo shows in the header and as the favicon, looks right at small sizes and in dark mode, nothing refers to the old one, and lint, build and a11y pass.

### Phase 24: Owner requests: simpler question writing and fixes (added 29 Nov 2026)

Goal: the owner wants writing a question to be quicker, with fewer fields, plus some fixes found while using the live site.

- [x] **24.1 Fix: "Changes saved" shows again on a later edit**
  Bug: edit a question, save, view the question, then click Edit again, and the edit page shows "✓ Changes saved. The new version is live." as if the second edit had already been saved. Find why the message comes back (for example a `?saved=1` URL parameter, a form state that persists through the client-side router cache, or a redirect), and make it show only straight after a save. Check `web/app/questions/[id]/edit/page.tsx` and the edit form's action.
  Done when: the message appears after saving and not when opening the edit page again (a test, or a clearly reasoned fix if it's router state), and lint, build and a11y pass.

- [x] **24.2 Show who wrote each question**
  Owner request: the question page doesn't say who wrote a question. Questions already store `author` (the writer's username, or "Anonymous" if they chose that), and people set a username under **Account** (`profiles.display_name`). Show a quiet line on the question page, for example "Question by jbeda", and "Question by Anonymous" for anonymous questions (owner's choice, 29 Nov 2026), with a link to History for later edits. Show it after the answer is revealed if showing it before could bias people; log where it goes. Crediting by username already requires one (`web/app/submit/actions.ts` refuses "username" credit without a display name), so no change is needed there. Handle file questions (`author:` in `questions/`) the same way.
  Done when: a question by a named writer shows their username, anonymous questions show "Question by Anonymous", no email address can ever appear (test), and lint, build and a11y pass.

- [x] **24.3 Remove the difficulty estimate from writing a question**
  Owner request, to streamline writing: drop the "expected difficulty" field from the submit and edit forms (`web/app/submit/SubmitForm.tsx`, `web/lib/submissions/build.ts`). Difficulty is measured from answers anyway (PLAN.md, Difficulty); a new question should start at a sensible default (for example medium; log it) in the Elo model (`web/lib/difficulty/data.ts`) and in anything that filters by difficulty (Practise, `web/lib/practice/select.ts`). Make the field optional in `schema/question.schema.json`, `scripts/validate_questions.py` (and its tests), `docs/question-format.md`, `questions/_template.md` and `web/lib/questions/types.ts`, keeping existing values where questions already have one. Keep the occasional "how hard was this?" prompt after answering, which is how difficulty is refined. Update PLAN.md's "Starting point" line.
  Done when: questions can be written and edited without a difficulty, new ones start at the default, existing ones keep theirs, Practise's difficulty filter still works (tests), the validator accepts files with or without it, and all checks pass.

- [x] **24.4 Remove the image description field**
  Owner request, to streamline writing: remove "Describe the image (read aloud by screen readers)" from `web/app/submit/ImageUpload.tsx`. The owner notes most descriptions give the answer away. Images still need an `alt` attribute for accessibility (and the a11y checks): use a neutral, fixed text such as "Image for this question" for every question image, including existing ones (so old descriptions don't give answers away either). Make `alt` optional in `schema/question.schema.json`, the validator and its tests, `build.ts`, `docs/question-format.md` and `questions/_template.md`. Log the accessibility trade-off in DECISIONS.md (screen reader users won't get a description; the question text should describe anything needed to answer it).
  Done when: no description field is shown, every question image has the neutral alt text, the validator accepts images without `alt`, and all checks pass.

- [x] **24.5 Image credit behind a "Show image credit" button**
  Owner request: the credit line under a question's image (21.3) takes up room and can give the answer away through the image's title. On the question page (and the submit preview), replace it with a small, quiet "Image credit" disclosure (for example a `<details>` element) that shows the full credit when opened: author, licence with link, source link, changes. Leave out the image's title from the visible credit unless opened (or drop it from the credit entirely; log the choice). Keep the warning visible as it is today when an image's credit is missing (21.3's legacy images). The credit must stay one click away next to the image, which meets the CC licences' "reasonable to the medium" attribution; note that in DECISIONS.md. Keyboard and screen reader friendly.
  Done when: the credit is hidden behind the button and complete when opened, missing-credit warnings still show, and lint, build and a11y pass.

- [x] **24.6 Editing hint without the "______" sentence**
  On the **Edit question** screen, the explanation hint reads: "Because letters can change, write \correct for the correct answer and \answer1 to \answer5 for an option, using the box numbers above. Students see the right letter. Replace each ______ with your reasoning." The last sentence makes no sense there, because an existing explanation has no "______" left. Show the "Replace each ______ with your reasoning." sentence only when the explanation still contains "______" (or only on the new-question form; log which), and keep the \correct and \answer1 to \answer5 reminder in both. See `web/app/submit/SubmitForm.tsx` and `web/lib/questions/placeholders.ts`.
  Done when: the edit screen shows the reminder without the blank-line sentence, a new question still shows it, and lint, build and a11y pass.

- [x] **24.7 "Back to my questions" from My questions**
  Opening a question from **My questions** (`web/app/my-questions/page.tsx`) shows "← Back to Paediatrics" (its first tag). Show "← Back to my questions" when that's where the person came from, for example by adding `?from=my-questions` to those links and reading it on the question page (check how the back link is chosen today in `web/app/questions/[id]/page.tsx` and `NextQuestion.tsx`, and follow the same pattern used for practice sessions). Keep the existing back links everywhere else. Only accept known `from` values.
  Done when: from My questions the link says "Back to my questions" and goes there, other routes are unchanged (test of the link choice), and lint, build and a11y pass.

- [x] **24.8 Admins can delete a question; delete those tagged `flag-for-deletion`**
  Owner request: let admins delete a question, from the question page or its History (with a confirmation step and an optional reason). Prefer a soft delete that can be undone (for example a `deleted_at` column, or reusing the admin hide from 16.x if it already does the job; log which) over removing rows, so answers, ratings and history aren't lost. A deleted question disappears everywhere: lists, Practise, tag counts, search, the tags pages and progress. This must work for questions that only exist as files in `questions/` too (record the deletion in the database so the app skips the file), and `npm run export-questions` should then remove the deleted question's file from `questions/` (log it). New migration with the next free number: admin-only function, `rls_check.sql` checks (a normal user can't delete), `database.types.ts`, and a BLOCKERS.md line for the owner to run it. The owner has tagged some questions `flag-for-deletion` on the live site: in the same migration, delete (in the same soft way) every question in `bank_questions` whose current content has that tag. Also delete any file in `questions/` carrying the tag, in git. Make sure `flag-for-deletion` doesn't show in tag lists, suggestions or Top tags while it's in use.
  Done when: an admin can delete and undo, deleted questions appear nowhere (tests), the migration deletes the tagged questions once run, non-admins can't (database check), and lint, build and a11y pass.

- [x] **24.9 Shorter starting explanation: "\correct is correct because"**
  Owner request: the explanation the editor fills in for a new question starts each line with "Answer", for example "Answer \correct is correct because ______" and "Answer \answer2 is wrong because ______". Drop the word "Answer", giving "\correct is correct because ______" and "\answer2 is wrong because ______" (students see, for example, "B is correct because…"). Change `explanationTemplate` in `web/lib/questions/placeholders.ts`, and update `isUntouchedTemplate` so it recognises both the new lines and the old "Answer …" ones (a half-written draft may still have them), plus the tests in `placeholders.test.ts` and `web/lib/submissions/build.test.ts`. Update any docs or help text that quote the old wording (`docs/question-format.md`, CONTRIBUTING.md, `questions/_template.md`). Don't change existing questions (owner's instruction).
  Done when: a new question's starting explanation has no "Answer" prefix, untouched templates in either wording are still detected (tests), and lint, build and a11y pass.

- [x] **24.10 A "Questions" page, most answered first**
  Owner request: add a **Questions** page (for example `/questions`, linked from the header or the Topics/Tags pages; log where) listing every visible question, ranked by how many people have answered it, most first. Each row shows the start of the question stem (one line, cut off neatly), its tags, and the number of people who've answered it (count people, not attempts, for consistency with the answer bars; log it), linking to the question. Use existing totals if there's a suitable function (check `question_stats` and the answer-count functions in the migrations), or add a totals-only function in a new migration (no names, like `answer_choice_counts`; `rls_check.sql` checks; `database.types.ts`; BLOCKERS.md line). It must work before any such migration runs (for example showing questions without counts, sorted by newest). Hidden, out-of-rotation and deleted (24.8) questions are left out. Paginate or show the first 50 with a "Show more" if the bank grows. Works on a phone without sideways scrolling.
  Done when: the page lists questions most answered first with correct counts (tests of the sorting and filtering), works without the migration, and lint, build and a11y pass.

- [x] **24.11 My questions: a total and your top 5 tags**
  Owner request: at the top of **My questions** (`web/app/my-questions/page.tsx`), show how many questions you've written in total, and your top 5 tags, each with how many of your questions carry it (for example "paediatrics 4, cardiovascular 2"), most first, each linking to its tag page. Count from the same list the page already shows (so hidden or deleted questions are handled consistently with it; log how), and leave out automatic tags such as `needs-reference` and `flag-for-deletion`. Break ties alphabetically. Show fewer than 5 if you've used fewer tags, and nothing extra if you haven't written any. Put the counting in a small pure function with unit tests.
  Done when: the total and top tags show and match the list (unit tests, including ties and fewer than 5 tags), it works on a phone, and lint, build and a11y pass.

- [x] **24.12 Live tag counts in "All of these tags" mode**
  Owner request, building on 23.3: on Practise, when **All of these tags** is chosen, the number shown beside each tag should update live as boxes are ticked, to show how many questions would match if that tag were included with the ones already ticked. For a ticked tag that's the number matching every ticked tag; for an unticked tag it's the number matching every ticked tag plus that one. Counts fall as more tags are ticked, down to zero. With nothing ticked, or in **Any of these tags** mode, show the normal per-tag counts as today. Dim tags whose count is zero but keep them clickable (log the choice). Work it out in the browser from each question's tags (passed to the form from the same visible-question list `startPractice` uses, so the numbers match what a session would get), with the counting in a small pure function with unit tests. Announce the changed total for screen readers politely (an `aria-live="polite"` summary such as "12 questions match all ticked tags"), not every tag's count.
  Done when: in "all" mode the counts match the questions a session would pick (unit tests with overlapping tags, including a zero case), "any" mode is unchanged, it works with the keyboard and a screen reader, and lint, build and a11y pass.

Follow-up found while doing Phase 23 (placed after the owner's requests so they come first):

- [x] **23.5 Difficulty may only see the first 1,000 answers**
  Found in 23.1. `getDifficultyData` (`web/lib/difficulty/data.ts`) reads every first attempt through the `first_attempts_for_difficulty()` RPC in one request. Supabase's API caps responses at its **Max rows** setting (1,000 by default, under Project Settings, API), and that cap applies to functions that return rows as well as to tables. If so, once the bank has more than 1,000 first attempts, the Elo replay silently uses only part of them. First confirm the cap applies (for example with a local database, or by checking the Supabase docs and the response's `Content-Range` header). If it does, read the rows in pages (`.range()`) until a short page comes back, or move the replay into the database. Note that `answer_choice_counts_by_version` and the other per-question totals return few rows and aren't affected.
  Done when: difficulty uses every first attempt however many there are (a test with more than 1,000 fake rows through the paging code), the finding is logged in DECISIONS.md, and lint, build and tests pass.

### Phase 25: Owner requests: header, answered questions and keyboard shortcuts (added 29 Nov 2026)

- [x] **25.1 Remove the "Home" link from the header**
  Owner request, to save space: drop **Home** from the header navigation (`web/components/SiteHeader.tsx`); the logo already takes people home. Make sure the logo link has an accessible name such as "LibreMedicine home" and a visible focus style, and that nothing else (mobile menu, skip links, tests, the a11y script) relies on the Home link.
  Done when: the header has no Home link, the logo goes to `/` with a clear accessible name, the header fits better on a phone, and lint, build and a11y pass.

- [x] **25.2 Make the admin "Delete question" button red**
  Owner request: the admin delete button (24.8) should look dangerous. Give it a red "danger" style (a new class or variable in `web/app/globals.css`, reusing an existing error colour if there is one) with enough contrast in light and dark mode, including hover and focus states. Use the same style for the final confirm step. Leave "undo delete" (restore) in the normal style.
  Done when: the delete button and its confirmation are red in both themes with WCAG AA contrast, and lint, build and a11y pass.

- [x] **25.3 Show which questions you've already answered**
  Owner request: in question lists (the **Questions** page from 24.10, tag pages `/topics/[tag]`, and anywhere else that lists questions; log which), mark questions the signed-in person has answered before with a small, quiet cue, for example a tick and "Answered" (text or an accessible label, not colour alone). On the question page, if you've answered it before, show a short note before you answer, for example "You answered this on 3 Dec 2026", without saying whether you were right (so it doesn't give the answer away); after answering, it can add what you chose last time and whether it was right. Use the person's own attempts only (attempts are private to each user under RLS already); fetch them in one query per page, not one per question. Logged-out visitors see no cues.
  Done when: answered questions are marked in the lists, the question page notes a repeat without revealing the answer beforehand, the selection logic has unit tests, and lint, build and a11y pass.

- [x] **25.4 Keyboard shortcuts for answering questions**
  Owner request: on the question page, **A** to **E** pick an answer (matching the letters shown), **Enter** or **Space** submits the chosen answer, and once the answer is shown, **Enter** or **Space** goes to the next question (in a practice session, or wherever the "Next question" button leads). Ignore keys while typing in a text field (report form, edit boxes, rating comments) or with Ctrl, Cmd or Alt held, and don't double-trigger when a button already has focus (Space and Enter already press a focused button). Accessibility rule (WCAG 2.1.4): single-letter shortcuts must be switchable off, so add an on/off setting (for example on the Account page, stored in the browser if there's no profile field; log it), on by default. Tell people about them in a smart, unobtrusive place: a short hint near the answer options on screens with a keyboard (hidden on touch-only devices, for example with `@media (hover: hover) and (pointer: fine)`), such as "Tip: press A–E to answer, Enter to submit", plus a "Keyboard shortcuts" section on the help or about page; optionally **?** opens a small list. Log the choices.
  Done when: answering and moving on work from the keyboard alone, shortcuts don't fire while typing, they can be turned off, the hint shows on desktop but not phones, the key handling has unit tests, and lint, build and a11y pass.

### Phase 26: Owner requests: usernames, trying without an account, progress and per-answer explanations (added 8 Dec 2026)

The owner also asked for the starting explanation without "Answer" and for a Questions page ranked by most answered; both were already done (24.9 and 24.10), so they aren't repeated here. On 8 Dec 2026 the owner ran migrations 0013 to 0021 and deployed the site on Vercel.

- [x] **26.1 Choose a username when signing up**
  Owner request: sign-up (`web/app/login/LoginForm.tsx`, `signUp` in `web/app/login/actions.ts`) must ask for a username, with a short note such as "Your username is only shown publicly if you write a question and choose to be credited by name. Otherwise nobody sees it." Reuse the rules the Account page already applies (`web/app/account/UsernameForm.tsx` and its action: length, allowed characters, uniqueness if enforced) by moving them into one shared, unit-tested function. Because email confirmation means there's no session at sign-up, pass the username in `options.data` and have the sign-up trigger copy it into `profiles.display_name`: a new migration (next free number) replacing `handle_new_user` to read `raw_user_meta_data ->> 'username'` first, with `rls_check.sql` checks and a BLOCKERS.md line. Check it's free before calling `signUp` if uniqueness is enforced, and don't let a clash make the trigger fail (a failed trigger blocks the sign-up). Until the migration runs, and for existing accounts without a username, show signed-in people a quiet prompt to choose one (for example on Account and on Write a question) that links to the Account form. Log the wording.
  Done when: a new sign-up can't go ahead without a valid username, the username lands on the profile (via the migration), people without one are prompted, the shared rules have unit tests, and lint, build and a11y pass.

- [x] **26.2 "Try 10 questions without signing up"**
  Owner request: on the home page (`web/app/page.tsx`), for logged-out visitors, add a clear "Try 10 questions without signing up" button. It starts a short session of the 10 highest-rated visible questions (the same quality ranking used elsewhere, `web/lib/quality/`; fall back to a sensible order if there are too few ratings; log it), leaving out hidden, out-of-rotation and deleted ones. Use a new public route (for example `/try`, added to `web/lib/auth/public-paths.ts`) so the logged-in question pages and their saving code don't change. Answers are checked on the server without saving anything: no attempt rows, no ratings or difficulty prompts, no edit or report buttons. So they never count towards rankings, difficulty or answer bars (only signed-in answers do). Keep the place in the URL as practice sessions do (`web/lib/practice/session.ts`). After the 10th question, show a short score and a prompt to create a free account ("Sign up to keep practising, track your progress and write questions"), linking to sign-up. Show the explanation after each answer as usual, and the keyboard shortcuts from 25.4 if simple to reuse. Signed-in visitors who open `/try` are sent to Practise.
  Done when: a logged-out visitor can answer 10 top-rated questions and is then prompted to sign up, nothing is written to the database for those answers (test of the check action), signed-in behaviour is unchanged, and lint, build and a11y pass.

- [x] **26.3 A bar showing how much of the bank you've done**
  Owner request: show signed-in users how many questions in the bank they've answered, for example a slim bar under the header: "You've answered 12 of 33 questions (36%)". Count distinct visible questions the person has answered at least once, out of all visible questions (leave out hidden, out-of-rotation and deleted ones; log how answered-then-hidden questions count). Use one cheap query for the person's answered ids (25.3 already fetches these) and the visible-question list the app already builds; don't slow every page (stream it behind Suspense, as `SiteHeader` does). Make it accessible: a real `<progress>` or `role="progressbar"` with the text visible, not colour alone, fine in light and dark mode and on a phone. Logged-out visitors see nothing. Put the counting in a small pure function with unit tests. Log where it goes and why.
  Done when: signed-in pages show the bar with the right numbers (unit tests, including zero and all answered), logged-out pages don't, and lint, build and a11y pass.

- [x] **26.4 Keep your place in a practice session**
  Owner request: today a session lives only in the URL (`?session=…&t=…`), so going to another page (for example Write a question) and then clicking **Practise** in the header starts again from the form. While a session is running, remember it in the browser (localStorage: the session ids, start time and the current question; log why not the database) and: (a) make the header's **Practise** link stand out as "running", for example "Practise · 3/10" with a small dot, plus an accessible name like "Practise, session in progress, question 3 of 10", not colour alone; (b) make that link go straight back to the current question in the session; (c) on the Practise page, show "Resume your session (question 3 of 10)" and a "Start a new session" choice so people can still start afresh, with "End session" to clear it. Clear the saved session on reaching the results page, on ending it, and on sign-out. The header is a server component, so the Practise link needs a small client component. It must work in the mobile menu too. Put the saved-session logic (read, write, validate, expire after for example 24 hours; log it) in a small pure module with unit tests.
  Done when: leaving a session and clicking Practise returns to the same question, the link shows the session is running (accessible), a new session can still be started, and lint, build, tests and a11y pass.

- [x] **26.5 Explain each answer under the answer itself**
  Owner request: the `\answer1`–`\answer5` lines in the explanation read oddly, because options are sorted alphabetically after writing, so `\answer1` may show as "D" and come after `\answer2`'s "B". Chosen design (owner unsure; log the reasoning and the alternatives considered): give each option its own optional **"Why is this right or wrong?"** box, directly under that option's box in the editor, and keep a separate general **Explanation** box for the overall teaching point. After answering, show each option's reason under that option (in `AnsweredOptions.tsx`, beside the "how others answered" bars), so the reason always sits next to the answer it's about, whatever letter it ends up with. Format: options become objects with `text` and an optional `explanation` (or a parallel field keyed safely; log which), in `schema/question.schema.json`, `scripts/validate_questions.py` and its tests, `docs/question-format.md`, `questions/_template.md`, `web/lib/questions/types.ts`, `web/lib/submissions/build.ts` and the file export. Old questions must keep working unchanged (plain-string options and a single explanation with placeholders), and placeholders still work in every text. New questions: the general explanation no longer starts with the per-option "______" lines, since each option now has its own box (this replaces 24.9's starting text for new questions; log it). Check that minor edits, restores and the answer bars (which match by option text, `chosen_text`) still work when an option's reason changes but its text doesn't. Update `isUntouchedTemplate` and the 24.6 hint accordingly.
  Done when: writers can give a reason per option, students see each reason under its option after answering, old questions and files still validate and display as before (tests), and all checks pass.

- [x] **26.6 Cite references in the text with \cite{1}**
  Owner request: let writers point to a particular reference from a particular sentence, not only list references at the end. Keep the "Add reference" button (references stay a numbered list in the order added; see `web/lib/questions/references.ts`, `web/components/ReferenceList.tsx` and the submit form). In any explanation text (the general explanation and, after 26.5, each option's reason), `\cite{1}` shows as a superscript or bracketed "[1]" linking to reference 1 in the list (with an accessible name such as "Reference 1"), and `\cite{1,3}` as "[1, 3]" (log the exact style). Number the list visibly so readers can match them. Writers should see the reference numbers beside each reference box in the editor, and a small hint near the explanation ("Cite a reference with \cite{1}"). Validate: a `\cite` of a reference that doesn't exist is an error in the editor and in `scripts/validate_questions.py` (with tests); removing or reordering a reference in the editor must not silently point citations at the wrong source (for example renumber the `\cite`s to match, or warn; log which). Document it in `docs/question-format.md`, CONTRIBUTING.md and `questions/_template.md`. Existing questions without `\cite` display as today. Make it work alongside the `\correct`/`\answerN` placeholders in `web/lib/questions/placeholders.ts`, and render citations in the submit preview too.
  Done when: `\cite{n}` renders as a linked [n] wherever explanations show, bad citations are caught in the editor and the validator (tests), removing or reordering references keeps citations right, and all checks pass.

- [x] **26.7 A "Feedback" link in the footer with a simple form**
  Owner request (8 Dec 2026): add **Feedback** to the footer beside Licences and Privacy (`FOOTER_NAV` in `web/lib/nav.ts`), leading to a page (for example `/feedback`, public, added to `web/lib/auth/public-paths.ts`) with a basic form for feature requests, bugs or anything else: a type (Feature request, Something's wrong, Other), a message box (required, with a sensible length limit), and an optional reply email for logged-out visitors (signed-in people's account is linked instead; say so). Store it in a new `feedback` table (next free migration number): anyone may insert (including logged-out visitors, rate-limited, for example 5 an hour per signed-in person and an overall hourly cap on logged-out messages, since IP addresses aren't stored; log it), nobody but admins may read, plus `rls_check.sql` checks and a BLOCKERS.md line to run the migration. Show admins the list (for example on the admin pages, newest first, with a "done" toggle). Validate on the server in a small pure function with unit tests; never show the submitted text back as HTML. Add a line to the privacy notice about what's stored. Log the choices.
  Done when: the footer links to the form, a message can be sent signed in or out and lands in the table, admins can read it and others can't (rls_check), the validation has unit tests, and lint, build and a11y pass.

- [x] **26.8 Use libremedicine@gmail.com instead of the old address**
  Owner request (8 Dec 2026): replace the old address with libremedicine@gmail.com everywhere. Found when adding this task: the address isn't in any project file. It appears (a) as the git author email for new commits (`git config user.email`), (b) as the author of all 174 past commits, and (c) in the project's folder path, which is the owner's Google Drive name. Do: set the repository's git `user.email` to libremedicine@gmail.com (repository-level only, not global); set `NEXT_PUBLIC_CONTACT_EMAIL=libremedicine@gmail.com` in `web/.env.local` and as the example in `web/.env.example` and the docs, so the Privacy and Account pages show it; re-check the code, docs and `.claude/` for the old address. Don't rewrite past commits (it changes every commit id and needs a force push): write it up in BLOCKERS.md as the owner's choice, with the command if they want it. The folder path can't be changed from here. Add a BLOCKERS.md line telling the owner to add `NEXT_PUBLIC_CONTACT_EMAIL` to Vercel's environment variables and redeploy, and update the existing contact-email blocker (17.1).
  Done when: new commits use the new address, the contact address shows on the Privacy and Account pages locally, nothing in the repository mentions the old address, and the remaining owner steps are in BLOCKERS.md.

- [x] **26.9 Check everything after Phase 26**
  Run every check (validator, pytest, lint, type-check, tests, build, a11y), update docs/STATUS.md (it was last updated on 28 Nov: migrations, test counts, Phases 23 to 26, the site now being live) and README.md's "What exists today" table. Remove the old one-off rules that point at `/Users/jfbeda/Desktop/LibreMedicine` from `.claude/settings.local.json` (the project has moved), keeping general rules. Then add any follow-up work as new `- [ ]` tasks under "Follow-ups". Then tick this task.
  Done when: all checks pass, the docs match the app, and follow-ups are listed.

### Follow-ups from Phase 26 (found in 26.9, 8 Dec 2026)

- [x] **26.10 Move old "A: …" explanation lines into the per-option boxes when editing**
  Older questions explain each option inside the general explanation (lines starting `A:` or `\answerA is wrong because…`). When such a question is opened in the editor, offer a one-click "Move each option's lines into its own box" that splits those paragraphs into `optionExplanations` (by the option they name, following placeholders and re-lettering), leaving the rest as the general explanation. Never do it automatically; the writer sees the result in the preview before saving. Put the splitting in a pure function with unit tests (both line styles, placeholders, text before and after the option lines, nothing to split).
  Done when: an old-style question can be converted in the editor with one click, the preview shows the reasons under their options, the splitter has unit tests, and lint, build and a11y pass.

- [x] **26.11 Make the accessibility check fast and reliable on question pages with images**
  `npm run a11y` checks one prerendered question page, the first one built. When that question has an uploaded image, headless Chrome waits on the remote image, and the run took over 10 minutes in 26.7 (it passed, but looked stuck). Make the check independent of the network: for example, have the local server answer any request for a non-local image with a tiny placeholder, or prefer a question without an image. Log the choice.
  Done when: `npm run a11y` finishes in a couple of minutes whatever the first question is, still checks a question page, and still passes.

- [x] **26.12 Tell admins about new feedback**
  Feedback (26.7) only shows on the admin Feedback page, so it's easy to miss. Show admins a count of feedback not yet done, for example "Feedback (3)" in the admin header link (from one cheap count query, streamed behind Suspense like the rest of the header), with an accessible name such as "Feedback, 3 not done". Logged-out and non-admin people see nothing.
  Done when: admins see how much feedback is waiting, others don't, the count logic has a unit test, and lint, build and a11y pass.

### Phase 27: Owner request: a thank-you and donation prompt every 100 questions (added 8 Dec 2026)

- [x] **27.1 Show a thank-you screen at every 100 answers**
  Owner request: each time a signed-in person reaches 100, 200, 300… answered questions, show a dialog such as "You've done 200 questions so far! Thanks for using LibreMedicine. It's free and run by volunteers; if it's helping you, please consider donating to keep it going, even £1 makes a difference." with a "Buy me a coffee" link to https://buymeacoffee.com/jack_beda (opens in a new tab, `rel="noopener"`) and a "Maybe later" button. Count every saved answer (attempt rows, RLS returns only your own), using one cheap count query (`head: true`) alongside the existing `getAnswerExtras` queries, after the answer is saved. Remember shown milestones in localStorage so a reload doesn't show it twice (log why not the database). Not in "Try 10 questions" (nothing saved). Accessible: a real modal dialog (`<dialog>` with `showModal`), focus moved into it and returned afterwards, Escape closes it, fine in light and dark mode and on a phone. Put the milestone logic (is this count a milestone, was it already shown, the wording) in a small pure module with unit tests. Log the wording.
  Done when: answering the 100th, 200th… question shows the dialog once, the logic has unit tests, and lint, build, tests and a11y pass.

### Phase 28: Apps, part 1: get the website ready (owner request, 8 Dec 2026)

The owner asked for an Android app and an iPhone app. The plan is in `docs/MOBILE-PLAN.md` (read it first): one Capacitor shell in a new `mobile/` folder that shows the live website and adds native features. Take it slowly, one task per commit.

- [x] **28.1 Let the website know when it's inside the app**
  The shell will add `LibreMedicineApp/android` or `LibreMedicineApp/ios` to the user agent (29.1). Add `web/lib/app/native.ts`: a pure `appPlatform(userAgent)` returning `"android" | "ios" | null` (unit tests), a `useAppPlatform()` hook (`useSyncExternalStore`, `null` on the server so prerendered pages don't change), and a `nativePlugin(name)` helper that returns `window.Capacitor?.Plugins?.[name]` or undefined (typed loosely; no Capacitor dependency in `web/`). Use it to hide the Google sign-in button and the 27.1 donation dialog inside the apps (docs/MOBILE-PLAN.md explains why). Log it.
  Done when: the detection has unit tests, Google sign-in and the donation dialog are hidden when the user agent says app, the website is unchanged otherwise, and lint, build, tests and a11y pass.

- [x] **28.2 A web app manifest and proper icons**
  Add `web/app/manifest.ts` (name, short name, start URL `/`, display `standalone`, theme and background colours from the design tokens, icons). Generate PNG icons (192, 512 and a maskable 512 with safe padding) from `web/app/icon.svg` into `web/public/` with a small script (log the tool; no new runtime dependency). The same source art is reused for the app icons in 29.3.
  Done when: the manifest is served, icons exist and look right, and lint, build and a11y pass.

- [x] **28.3 Phone layout: safe areas and touch targets**
  Set `viewport-fit=cover` (Next.js `viewport` export) and pad the header, footer and fixed elements with `env(safe-area-inset-*)` so nothing hides under a notch or the home bar. Check touch targets are at least 44 px on the question page, the header menu and the practice controls, and that nothing relies on hover. Add a narrow-screen (390 px) pass to `npm run a11y` if it's simple, otherwise check by hand and log it.
  Done when: pages fit a phone screen with a notch, touch targets are big enough, and lint, build and a11y pass.

- [x] **28.4 Delete your own account (required by both app stores)**
  Moved from Parked: Apple and Google both require that people who can create an account in the app can also delete it there. Add "Delete my account" to the Account page: a clear warning (what's deleted: email, answers, ratings, reports, feedback; what stays: questions you wrote, released CC BY-SA 4.0, credited as "Anonymous"), and typing DELETE to confirm. A new migration (next free number) adds a `delete_my_account()` SECURITY DEFINER function that changes the caller's credits to "Anonymous" and deletes their `auth.users` row (cascades do the rest; check every table's foreign key), callable only by the signed-in user for themselves; `rls_check.sql` checks and a BLOCKERS.md line. Then sign out and show a goodbye page. Update the privacy notice and docs/BETA-CHECKLIST.md (deletion is no longer by email). Validation in a pure function with unit tests. Log it.
  Done when: a signed-in person can delete their account from the Account page (via the migration), credits become "Anonymous", the checks are in rls_check.sql, and lint, build, tests and a11y pass.

### Phase 29: Apps, part 2: the shared app shell (owner request, 8 Dec 2026)

- [x] **29.1 Create the app shell in `mobile/`**
  New folder `mobile/` with its own `package.json` (Capacitor CLI and core, latest major, pinned), `capacitor.config.ts` (app id `org.libremedicine.app`, name "LibreMedicine", `server.url` from an `LM_SITE_URL` environment variable with the default `https://libremedicine.vercel.app`, `appendUserAgent: "LibreMedicineApp"` plus the platform, only the site's own host allowed inside the app), a minimal `www/index.html`, a `mobile/README.md` (what it is, how to run it) and `.gitignore` entries. Make sure `web/` lint, tests, build and Vercel are unaffected (Vercel's root directory is `web`). Add a BLOCKERS.md line asking the owner to confirm the live address. Log the app id and the choices.
  Done when: `mobile/` installs and `npx cap doctor` (or equivalent) runs, the website's checks still pass, and the choices are logged.

- [x] **29.2 An offline screen**
  When the site can't be reached (no signal, site down), show a friendly screen shipped inside the app instead of a browser error: the logo, "You're offline", a short explanation and a "Try again" button that reloads the site. Use Capacitor's error page setting (`server.errorPath`) or equivalent; check light and dark mode and accessibility. Log it.
  Done when: the offline screen exists, is wired into the config, passes an axe check, and is documented in `mobile/README.md`.

- [x] **29.3 App icon and splash screen**
  From the same source art as 28.2, make the app icon and a simple splash screen (logo on the background colour, light and dark) for both platforms, with `@capacitor/assets` or a small script (log which). Keep the source files in `mobile/assets/`.
  Done when: the source assets and generation step exist and are documented, ready for 30.1 and 31.1 to produce the platform files.

- [x] **29.4 Native touches**
  Using the plugins through `nativePlugin()` from 28.1: the Android back button goes back a page (and leaves the app from the home page), the status bar matches the site's light or dark theme, links to other sites open in the phone's browser, and a "Share" button on question pages uses the native share sheet in the app (and the Web Share API or copy-link on the website). Add the plugins to `mobile/package.json`. Keep each piece small and tested where it's logic. Log it.
  Done when: the pieces exist, the website still works without them, and lint, build, tests and a11y pass.

- [x] **29.5 Daily practice reminder (app only)**
  A real app feature for Apple's Guideline 4.2: on the Account page, inside the app only, "Remind me to practise each day" with a time picker, using local notifications (`@capacitor/local-notifications`; no server, no push). Ask for notification permission only when the person turns it on; save the setting on the phone. Tapping the notification opens Practise. Put the scheduling logic in a pure, unit-tested function. Log it.
  Done when: the setting shows only in the app, schedules and cancels a daily reminder, the logic has unit tests, and lint, build, tests and a11y pass.

### Phase 30: Apps, part 3: Android (owner request, 8 Dec 2026)

- [x] **30.1 Add the Android project**
  `npx cap add android` in `mobile/`, then set the app name, id, version (versionCode and versionName scheme; log it), minimum Android version (log it), the icon and splash from 29.3, and permissions (internet, notifications for 29.5, nothing else). Commit the `android/` project without build outputs.
  Done when: `mobile/android/` exists with the right name, id, icons and permissions, and is committed.

- [x] **30.2 Build an Android debug app**
  Building needs JDK 21 and the Android SDK (this Mac has Java 16 and an SDK with only platform-tools). If they can be installed in the user's home folder without admin rights, do so (log what and where), then build a debug APK with Gradle (`./gradlew assembleDebug`) and record its size. If not, write the exact install and build steps in `mobile/README.md` and a BLOCKERS.md line. Keep build outputs out of git (the project folder syncs to Google Drive, so say how to keep big build folders small).
  Done when: a debug APK builds, or the steps and the blocker are written down.

- [x] **30.3 Android release build and signing**
  Set up release signing that reads the upload key's details from a gitignored `keystore.properties` (never committed), and document in `mobile/README.md` how the owner creates the upload key, builds the release bundle (`bundleRelease`, .aab), and keeps the key safe (losing it is serious). Add a BLOCKERS.md line.
  Done when: the release build is configured, the steps are documented, and no secret is in git.

- [x] **30.4 Google Play listing pack**
  Write `docs/store/google-play.md`: app name, short and full description, category (Education or Medical; log which), content rating answers, the Data safety answers (from what the site actually stores: account email, username, answers, ratings, reports, feedback; no ads, no tracking; deletion via 28.4), privacy policy URL (`/privacy`), account deletion URL, the screenshots needed, and the testing track steps (internal testing first). Add a BLOCKERS.md line for the Google Play developer account and upload.
  Done when: the listing pack is complete and accurate, and the owner's steps are in BLOCKERS.md.

### Phase 31: Apps, part 4: iPhone (owner request, 8 Dec 2026)

- [x] **31.1 Add the iOS project**
  `npx cap add ios` in `mobile/` (log whether it uses Swift Package Manager or CocoaPods, and whether it works without Xcode), then set the display name, bundle id, version, the icon and splash from 29.3, and `Info.plist` entries (only what's used; the notification permission is asked at runtime). Commit the `ios/` project without build outputs.
  Done when: `mobile/ios/` exists with the right name, id and icons and is committed, or what couldn't be done without Xcode is in BLOCKERS.md.

- [x] **31.2 iPhone details**
  Swipe-from-the-edge to go back (`allowsBackForwardNavigationGestures`), status bar and safe areas on notched iPhones, no rubber-band scrolling showing a blank background, and links to other sites opening in Safari. Log anything that can only be checked in Xcode's simulator in BLOCKERS.md.
  Done when: the settings are in place and documented.

- [x] **31.3 Building and the App Store pack**
  Write the build steps (install Xcode, open `mobile/ios/App`, signing with the owner's Apple Developer team, run on a simulator and a phone, archive, TestFlight) in `mobile/README.md`, and `docs/store/app-store.md`: name, subtitle, description, keywords, category, age rating answers, App Privacy answers, privacy policy URL, review notes (what the native features are, why Google sign-in isn't offered, a demo account the owner must create), and screenshots needed. Add BLOCKERS.md lines for Xcode, the Apple Developer Program, signing and the demo account.
  Done when: the steps and the App Store pack are complete, and the owner's steps are in BLOCKERS.md.

### Phase 32: Wrap up the apps

- [x] **32.1 Check everything after Phases 27 to 31**
  Run every check (validator, pytest, lint, type-check, tests, build, a11y, and the Android build if 30.2 set it up), update docs/STATUS.md and README.md ("What exists today", and a short "Apps" section pointing at `mobile/README.md`), and make sure docs/MOBILE-PLAN.md matches what was built. Add follow-up work as new `- [ ]` tasks under "Follow-ups" (likely: a terms of use page, which Google Play's user-content policy expects (found in 30.4); Google sign-in through the phone's browser with Sign in with Apple; push notifications; offline practice; a way for admins to block or suspend abusive users, which Apple's user-content rule expects (found in 31.3)). Then tick this task.
  Done when: all checks pass, the docs match, and follow-ups are listed.

### Follow-ups from Phases 27 to 31 (found in 32.1, 9 Dec 2026)

- [x] **32.2 Run the app shell's tests in CI**
  `.github/workflows/ci.yml` runs the question checks and the website's checks but not `mobile/`. Add a step (or job) that runs `npm ci` and `npm test` in `mobile/`, with the same Node version as the web job.
  Done when: the workflow runs the mobile tests, and the YAML is valid.

- [x] **32.3 Terms of use page**
  Google Play's and Apple's rules for apps with user content expect terms people agree to (found in 30.4 and 31.3). Write a short, plain-English `/terms` page in the style of the privacy page: what LibreMedicine is (a study aid, not clinical advice), the licences people's contributions are released under (CC BY-SA 4.0 for questions), what isn't allowed (copied questions from paid banks, patient-identifiable images, abuse), how moderation works, and the contact address. Mark it clearly as a draft for the owner to check (log it in BLOCKERS.md), link it from the footer, the sign-up form ("By creating an account you agree to the terms"), and the store packs; add it to public paths and the a11y check.
  Done when: the page exists and is linked, the checks pass, and the owner's review is in BLOCKERS.md.

- [x] **32.4 Admins can suspend abusive users**
  Apple's user-content rule asks for a way to block abusive users (found in 31.3). Add a migration with a `suspended_at` column on profiles (set only by admins, through a SECURITY DEFINER function), make row level security refuse writes (questions, edits, reports, ratings, feedback, uploads) from suspended accounts, add Suspend and Unsuspend to the admin People page, and tell a suspended person on the Account page. Extend `rls_check.sql`. Add a BLOCKERS line for running the migration.
  Done when: suspended accounts can't write anything (checked in `rls_check.sql`), admins can suspend and unsuspend, and the checks pass.

- [x] **32.5 Offline practice in the apps**
  Strengthens the apps against Apple's "just a website" rule (4.2) and helps on the Tube. A small set of questions (for example the last practice session's, or 20 best-rated) saved on the phone for answering without a connection, with answers queued and sent when back online. Needs a design first, because answers are checked on the server today so the correct answer never reaches the phone early: write it up in DECISIONS.md (what's stored, how the answer stays hidden or why it's acceptable offline), then build it.
  Done when: the design is logged, the app can answer saved questions in airplane mode, and queued answers are sent on reconnecting.

### Phase 33: Website polish from the owner's testing (9 Dec 2026)

The owner wants to focus on the website for now; the apps wait until there is a user base.

- [x] **33.1 Fix the infinite recursion in tag_follows policies**
  Running `rls_check.sql` on the live database failed with `42P17: infinite recursion detected in policy for relation "tag_follows"` on `insert into public.tag_follows`. Find the policy that refers back to its own table, fix it in a new migration, and make `rls_check.sql` run to the end. (33.12 removes following tags from the site, but the table and check must still work, or be dropped cleanly.)
  Done when: the policy no longer refers to itself, and the migration is in BLOCKERS.md for the owner to run.

- [x] **33.2 Progress bar only on My progress**
  Remove the progress bar everywhere except the My progress page.
  Done when: it appears only on My progress, and the checks pass.

- [x] **33.3 Fix the "Blocking Route" errors in local development**
  `npm run dev` shows `Route "/": Next.js encountered the unstable value Date.now() while prerendering` (also /practice, /my-questions), coming from the Supabase session read in SiteHeader inside RootLayout. Make the header's user lookup dynamic (inside Suspense, after a dynamic data access) so prerendering doesn't hit it.
  Done when: the dev server shows no Blocking Route errors on those pages, and the build passes.

- [x] **33.4 Drop "(with descriptions)" after "Browse all tags"**
  Done when: the link reads just "Browse all tags".

- [x] **33.5 Disclaimer once on the practice page**
  When answering, "Questions are written and edited by the community and may contain errors. A study aid, not clinical advice." appears under the question and in the footer. Keep it under the question; remove it from the footer.
  Done when: the footer no longer carries it, and it still appears under questions.

- [x] **33.6 Usernames must be unique at sign-up**
  The owner signed up a new account with the username of an existing account. Check whether the username is taken before creating the account ("That username is already taken"), and make the database refuse duplicates (case-insensitive), in a migration if needed.
  Done when: a taken username is refused at sign-up and on the Account page, and the database enforces it.

- [x] **33.7 Say the email is never shown**
  Start the sign-up username note with "Your email is never shown publicly."
  Done when: the sentence is there.

- [x] **33.8 Faster Submit answer and Next question**
  Both feel slow. Preload what comes next while the person reads: prefetch the next question while the current one is shown, and make submitting show the result without waiting for a full page load.
  Done when: Next question opens from a prefetched page, submitting shows the result quickly, and the checks pass.

- [x] **33.9 Remove the "How hard was this question?" prompt**
  Difficulty will come only from first attempts by signed-in users (share answered correctly first time). Remove the vote prompt; leave the old votes in the database.
  Done when: the prompt is gone, and difficulty shown on the site uses first-time correct answers only.

- [x] **33.10 Clearer Session results list**
  Colour-coded labels in their own column: green "Correct", red "Incorrect", grey "Not answered". Long question text is cut with … so every row is one line and the label never wraps.
  Done when: the labels are coloured, in a column, and rows stay on one line on a phone.

- [x] **33.11 Remove the key point hint text**
  Remove "The key point: what students should take away (leave a blank line between paragraphs)" from the Write a question form; leave everything else as it is.
  Done when: the text is gone.

- [x] **33.12 Add a new location or exam**
  In "Location (optional)" and "Exam (optional)" on the question form, add an "Add location…" / "Add exam…" option where the writer can type a new one, which then appears in the dropdown for everyone.
  Done when: a new value can be added and appears in the dropdown afterwards, and the checks pass.

- [x] **33.13 Remove following tags**
  Following a tag failed with "That tag couldn't be followed (you can follow up to 50)". The owner doesn't need the feature: remove the Follow button and everything that uses it on the site.
  Done when: no Follow button or followed-tags feature remains on the site, and the checks pass.

- [x] **33.14 One Write a question button on My questions**
  With no questions: keep only the filled button under "You haven't written any questions yet." With questions: no buttons (the header's "Write a question" is enough).
  Done when: the page shows at most one button.

- [x] **33.15 Front page wording**
  Change "Open source, code and questions" to "Creative Commons questions, open source code".
  Done when: the front page shows the new wording.

- [x] **33.16 Check everything after Phase 33**
  Run every check, update docs/STATUS.md, remind the owner about migrations to run, and add any follow-ups as new `- [ ]` tasks. Then tick this task.
  Done when: all checks pass and follow-ups are listed.

### Phase 34: Behind the scenes page (owner request, 9 Dec 2026)

- [x] **34.1 Drop the location hint**
  Remove "A country code of 2 to 5 capital letters, like IE or USA." under "New location" on the question form; leave the rest as it is.
  Done when: the hint is gone.

- [x] **34.2 "Behind the scenes" page**
  A plain-English page linked in the footer after "Feedback" that explains how difficulty is measured and the other clever parts: quality ranking, taking questions out of rotation, the answer bars, letters that follow re-sorted options, versions and edit conflicts, instant results. Every number on it must match the code (read the constants, don't guess). Public, and in the a11y check.
  Done when: the page is live in the footer, accurate, and the checks pass.

### Phase 35: Owner requests (9 Dec 2026)

- [x] **35.1 Thank-you note every 100 different questions**
  The note counted every saved answer, so re-answering counted. Count different questions answered (migration 0028, `my_answered_question_count()`), and show it only when the answer reaching the milestone is a first answer to that question.
  Done when: re-answers don't count, the checks pass, and the migration is in BLOCKERS.md.

### Phase 36: Owner requests (9 Dec 2026)

- [x] **36.1 Preview the milestone notes**
  "See the note" links on Behind the scenes open the real notes; fix the note closing itself straight away in development.
  Done when: the notes open from Behind the scenes and stay open.

- [x] **36.2 Write-a-question note every 20 questions**
  At 20, 40, 60, 80, 120… different questions, a note suggests writing a question, linking to Write a question; 100, 200… keep the thank-you.
  Done when: the right note shows at each milestone, and the checks pass.

- [x] **36.3–36.6 New wording for both notes**
  The owner's wording, with the running total ("the last 200 questions") and where donations go.
  Done when: the notes read as the owner asked.

- [x] **36.7 Fix the failing App shell check on GitHub**
  The CI "App shell" job failed: `node --test test/` works on Node 26 (used locally) but not Node 24 (used by GitHub), which treats the folder as a file. Use a file pattern instead. Also move GitHub's checkout and setup actions to their Node 24 versions, which clears the deprecation warnings.
  Done when: the app shell tests pass on Node 24 and Node 26.

- [x] **36.8 Allow no explanation when every wrong option is explained**
  On the question form, the explanation may be left empty as long as every "Why is option X wrong" box is filled. Keep it required otherwise. Apply the same rule in the question checker (`scripts/validate_questions.py` and the schema), so saved and exported questions agree.
  Done when: a question with all wrong options explained and no explanation saves, passes the validator and displays well; one missing either is refused with a clear message; and the checks pass.

- [x] **36.9 Move per-option lines into the option boxes, across the bank**
  Pull every question from the site, and for those whose explanation still has a paragraph per option (\answer1…, \correct…, "C: …"), move each paragraph into that option's box, as the editor's "Move each option's lines into its own box" button does. Keep the paragraph about the correct answer in the explanation where moving it would leave an empty explanation without every wrong option explained (36.8). Write the changes back to the site as minor edits, so each question keeps its history.
  Done when: the files are converted and valid, and the SQL that saves them on the site is ready for the owner (in BLOCKERS.md).

- [x] **37.1 "Forgot your password?"**
  The sign-in form links to a page that emails a link to choose a new password; the link signs the person in and opens a page to set it. The account page links to the same page to change a password.
  Done when: both pages work, the reset form doesn't reveal whether an account exists, the Supabase email template step is in docs/SETUP-supabase.md, and the checks pass.

- [x] **37.2 Page numbers in citations, as in LaTeX**
  `\cite[p. 3]{1}` shows as "[1, p. 3]" (and `\cite[ch. 2]{1,3}` as "[1, 3, ch. 2]"), on the site, in the editor preview and offline in the app; the validator and the editor accept it, and renumbering references keeps the note.
  Done when: it renders as above, typos such as `\cite[p. 3]` without a number are reported, the docs and help text mention it, and the checks pass.

- [x] **37.3 Comments on questions**
  After answering, a button under the answer says "Add a comment" when a question has no comments and "View comments (n)" otherwise; it opens a comments board with the comments, oldest first, and a box to write one. Signed-in people only (migration 0029).
  Done when: comments can be posted, read and deleted (your own; reviewers and admins any), the database refuses everything else (checked in `rls_check.sql`), the privacy notice, terms and account page mention comments, and the checks pass.

- [x] **37.4 Sort the Questions page**
  On /questions, add a "Sort by" choice: rating (high to low, low to high), date added (newest, oldest), difficulty (hardest first, easiest first), number of answers (most, fewest), and recently edited. Keep the current order as the default. Questions without enough ratings or answers for a measure go after the rest, whichever way the list is sorted. The choice goes in the address (e.g. `?sort=rating-desc`), so a sorted list can be shared or bookmarked. Also "Not answered by you first".
  Done when: each sort orders the list as described, the default is unchanged, and the checks pass.

- [x] **38.1 Allow for guessing in the difficulty ratings**
  The predicted chance of a right answer never drops below the chance of guessing (1 in the number of options), so a lucky guess moves the ratings less. Explained on Behind the scenes, with a short note on item response theory (IRT) as the likely replacement once there are enough answers (not built).
  Done when: the replay uses each question's guessing chance, Behind the scenes explains it and IRT, and the checks pass.

## Phase 39: the owner's ideas (10 Dec 2026)

- [x] **39.1 Count all answers too, and say both at the 100, 200... note**
  Count every answer the person has given (repeats included) as well as different questions. The thank-you note at 100, 200... then says "You've now tried 100 different questions (344 answers in total, counting repeats)" (owner's wording), keeping the rest of the note.
  Done when: the note shows both numbers, it still appears at the same moments, and the checks pass.

- [x] **39.2 Questions page: filter by answered, instead of "Not answered by you first"**
  Remove the "Not answered by you first" sort. Add a choice next to the sorts: All questions / Only ones I've answered / Only ones I haven't. It goes in the address with the sort (e.g. `?sort=rating-desc&show=unanswered`) and works without JavaScript.
  Done when: each choice lists the right questions, it combines with every sort, the count above the list matches, and the checks pass.

- [x] **39.3 Account page: turn off the "write a question" notes**
  A setting on the Account page that stops the note every 20 different questions asking people to write one. The donation note every 100 can't be turned off. The setting follows the account across devices.
  Done when: with it off, the write-a-question note never shows and the donation note still does; with it on, nothing changes; and the checks pass.

- [x] **39.4 Incognito mode on Practise**
  A tick box on the Practise screen. In incognito, nothing from the session is saved: answers don't count as done, don't appear in progress, don't move any Elo rating and don't bring up milestone notes. Comments and ratings still work as usual. Under the box: "Good for letting a friend use your account without changing your scores." A question first seen in incognito still counts as a first answer later; the owner is happy with that (10 Dec 2026).
  Done when: an incognito session saves no attempts (checked), it's clear on screen that incognito is on, comments and ratings still work, and the checks pass.

- [x] **39.5 Save options in alphabetical order**
  When a question is saved, put its options in alphabetical order (as they're shown to students), with the correct answer, each option's reason and any `\answerX` placeholders following their option, so the editor later shows them in the same order.
  Done when: a question saved with options out of order comes back from the editor in alphabetical order, the answer and reasons still match their options, the answer bars still count correctly, and the checks pass.

- [x] **39.6 Show the answer bars when revisiting an answered question**
  Show the "how others answered" bars when someone revisits a question they've already answered. Today they appear only straight after answering.
  Done when: the bars appear on a revisit (after answering again, or straight away; log which), they never give the answer away before it's been answered at least once, and the checks pass.

- [x] **39.7 Admin "Hide question" button**
  An admin "Hide question" (and "Show again") button on the question page or the Moderation page. Today admins can only restore versions or keep a question visible; hiding by hand needs SQL.
  Done when: an admin can hide and unhide a question from the site, nobody else can (checked in the database), hidden questions leave practice and lists as before, and the checks pass.

- [x] **39.8 Show what changed between two versions**
  On a question's history page, show what changed between a version and the one before it (a simple word or line diff).
  Done when: each version can show its changes against the previous one, readably and accessibly (not by colour alone), and the checks pass.

- [x] **39.9 Flag an edit as vandalism**
  Let people flag an edit in a question's history as vandalism, so admins can find bad edits quickly (for example a list on the Moderation page with a link to restore the version before).
  Done when: a signed-in person can flag an edit once, admins see flagged edits, flags are rate-limited and refused for suspended accounts, and the checks pass.

- [x] **39.10 Credits become "Anonymous" whenever an account is deleted**
  Self-service deletion already does this (28.4). Make it happen however an account is deleted, including from the Supabase dashboard, with a database trigger, so an emailed deletion request is one step instead of three.
  Done when: deleting a user directly in the database changes their named credits to "Anonymous", self-service deletion still works, the steps in the docs are updated, and the checks pass.

- [x] **39.11 Download your own data**
  A button on the Account page that downloads a copy of the person's own data (account details, answers, ratings, comments, reports, feedback, questions and edits) as a file.
  Done when: the download includes everything the privacy notice lists, only the person's own data, the privacy notice mentions it, and the checks pass.

- [x] **39.12 Copy uploaded images into the repository on export**
  When running `npm run export-questions`, copy the images questions use into the repository, and clean up images no longer used by any question.
  Done when: an export leaves the repository with every used image and no unused ones, question files point at their copies, and the checks pass.

- [x] **39.13 Sign up without an email**
  Username and password required, email optional. Without an email, a tick box saying a forgotten password can't be reset and the account and its progress would be lost. Accounts without an email get a reminder to add one every 40 different questions (except where the donation note shows). Needs Supabase's service role key on Vercel: no-email accounts are created on the server, already marked confirmed (so no email is sent), with a random address on a reserved `.invalid` domain that can never receive mail, never the username. Sign-in by username or email; "Forgot your password?" must skip such addresses; a way to add an email later on the Account page; and a sign-up limit per hour, since accounts cost nothing to make.
  Done when: both kinds of sign-up work, sign-in works by username or email, the reminder appears at the right counts, the privacy notice is updated, and the checks pass. Setting the key on Vercel is the owner's step (BLOCKERS.md).

- [x] **39.14 Exam mode on Practise**
  A tick box on the Practise screen. A timer counting up in the top right; no answers, reasons or answer bars until the whole set is submitted; then results, with a curve of the scores LibreMedicine's users would be expected to get on the same questions (from the question and user Elo ratings) marking where yours falls. Show the curve from the start, with a note under it that there aren't yet enough users for it to mean much, until there are (owner, 10 Dec 2026).
  Done when: an exam can be taken and submitted, nothing is revealed early, the results show your score, time and the curve with its note, the answers are saved as usual (unless incognito is also on), and the checks pass.

## Phase 40: Sign-up order and exam tweaks (owner, 10 Dec 2026)

- [x] **40.1 Sign-up form order**
  Ask for username first, then password, then confirm password, then email (optional), then the tick box.
  Done when: the form is in that order, the two passwords must match (checked in the browser and on the server), and the checks pass.

- [x] **40.2 Flag a question for review in exam mode**
  Before submitting, a question can be flagged to come back to, with the keyboard shortcut F. Flagged questions are marked in the question grid and listed when finishing.
  Done when: flags can be set and cleared with a button or F, survive a refresh, show in the grid and the finish screen, and the checks pass.

- [x] **40.3 No table under the exam results curve**
  Remove "Show as a table" from the results after an exam.
  Done when: it's gone, the curve still has its text summary for screen readers, and the checks pass.

## Phase 41: Owner requests (23 Dec 2026)

Order: two small pages first, then the editor changes (scrolling, then citations from smallest to largest), then saving drafts, the only one that needs a database change.

- [x] **41.1 Support page**
  A "Support" page, linked at the bottom of every page (the footer), that links to the owner's Buy Me a Coffee page (the same address as the donation note). Hidden inside the phone apps, like the donation note (store rules on payment links).
  Done when: the page exists, the footer links to it, it isn't shown in the apps, and the checks pass.

- [x] **41.2 Resources page**
  A "Resources" page listing outside practice websites: an ABG (arterial blood gas) practice site, an APGAR score practice site and a Bishop's score practice site. Only link sites that are confirmed to exist and be free; if no suitable site can be confirmed, leave it out and ask the owner in BLOCKERS.md.
  Done when: the page exists and is linked, every link works, and the checks pass.

- [x] **41.3 Two scrollers in the question editor**
  On wide screens the form and the preview each scroll on their own, so a long explanation doesn't mean scrolling far to move the preview. On phones (one column) the page scrolls as now.
  Done when: each side scrolls separately on wide screens, keyboard and screen reader use still work, phones are unchanged, and the checks pass.

- [x] **41.4 `\cite{?}` shows "[citation needed]"**
  Writing `\cite{?}` in a question shows a "[citation needed]" mark in the text, as on Wikipedia, so a writer can flag a claim that still needs a source.
  Done when: `\cite{?}` shows "[citation needed]" in the preview and on the question page, the validator and the form accept it, and the checks pass.

- [x] **41.5 The sentence being cited**
  A citation can carry the exact sentence from the source that supports the claim, so readers can check it.
  Done when: a writer can add the sentence to a citation in the editor, readers can see it, it's saved and exported with the question, and the checks pass.

- [x] **41.6 Paste BibTeX in the references section**
  An advanced option in the editor's references section: paste one or more BibTeX entries and they fill in the reference fields.
  Done when: pasting common BibTeX (article, book, website) fills the fields, anything it can't read is reported rather than lost, and the checks pass.

- [x] **41.7 Save a question as a draft**
  A "Save draft" button on the Write a question page. A draft is saved to the writer's account, isn't in the bank or visible to anyone else, and can be opened later from the writer's questions to finish and submit (only then it joins the bank).
  Done when: a draft can be saved, reopened, changed and submitted, nobody else can read it (checked in the database), it's included in "Download my data" and deleted with the account, and the checks pass.

- [x] **41.8 No limit on the number of references**
  Remove the cap of 5 references per question (owner, 23 Dec 2026). Keep a generous technical ceiling so the form and database can't be abused.
  Done when: a question can have more than 5 references in the editor, BibTeX paste and drafts, citations number correctly past 5, and the checks pass.

- [x] **41.9 `\cite{1, 3}` with a space, as in LaTeX**
  Citing several references as `\cite{1, 3}` (with spaces after commas, as LaTeX allows) works everywhere and the help text shows it (owner, 23 Dec 2026).
  Done when: `\cite{1, 3}` is accepted by the editor, the validator and the question page, the help text shows that form, and the checks pass.

- [x] **41.10 Check everything and add follow-ups**
  Run every check (validator, pytest, lint, type-check, tests, build), update docs/STATUS.md, remind the owner about migrations to run, and add any follow-ups as new `- [ ]` tasks. Then tick this task.
  Done 23 Dec 2026: every check passed (axe too, now including /support); STATUS.md updated; migration 0036 is in BLOCKERS.md. The owner's next requests became Phase 42 (their first item, no cap on references, was already 41.8).

## Phase 42: Practise page and answering (owner, 23 Dec 2026)

Order: the two quick fixes first, then the exam choice (needs a database change for the account setting), then the faster start, the largest.

- [x] **42.1 No "Show how others answered" link before answering**
  Remove the "Show how others answered (may hint at the answer)" link that 39.6 added above a question already answered before. The owner doesn't want it while answering. The bars still show after answering, as before.
  Done when: the link is gone, the bars still appear after each answer, and the checks pass.

- [x] **42.2 More space between "Incognito mode" and the question count**
  On the Practise page, the "Incognito mode" tick box sits too close to the "number of questions" dropdown.
  Done when: there's clear space between them on phone and desktop, and the checks pass.

- [x] **42.3 Choose an exam on the Practise page**
  An exam choice on the Practise page, UKMLA by default, with an "Include general questions" tick box, ticked by default, that adds questions not tied to one exam. People can save their default exam on the Account page (it follows the account).
  Done when: practising with an exam picks only that exam's questions (plus general ones when ticked), the defaults are UKMLA and ticked, the Account page setting changes the default, and the checks pass.

- [x] **42.4 Start practising faster**
  After "Start questions", "Choosing questions" takes a while. Choose and show the first question quickly, and choose the rest in the background while the person reads it.
  Done when: the first question appears noticeably sooner (measured before and after), the session still has the right questions in the right order, and the checks pass.

- [x] **42.5 Keyboard shortcuts in exam mode**
  A to E (choose an option) and Enter don't work in exam mode (owner, 23 Dec 2026). Make them work there as on question pages, following the same keyboard shortcut setting; Enter goes to the next question, since nothing is marked until the end.
  Done when: A to E choose and Enter moves on in exam mode, they don't fire while typing in a box or when the setting is off, F still flags, and the checks pass.

- [x] **42.6 Space after the ⚑ in "Flag for review"**
  In exam mode the ⚑ sits too close to "Flag" (owner, 23 Dec 2026).
  Done when: there's a clear space between them wherever the flag shows, and the checks pass.

- [x] **42.7 Check everything and add follow-ups**
  Run every check (validator, pytest, lint, type-check, tests, build, a11y), update docs/STATUS.md, remind the owner about migrations to run, and add any follow-ups as new `- [ ]` tasks. Then tick this task.

## Phase 43: Our own practice tools, and edit history colours (owner, 23 Dec 2026)

The owner clarified 41.2: the Resources page should hold LibreMedicine's own small practice tools (applets) for ABG, APGAR and Bishop's score, not links to other websites. ABG first.

- [x] **43.1 ABG tool**
  An arterial blood gas tool at /resources/abg, in place of the outside link: practise on made-up gases (scenario, values, choose what it shows, then a step-by-step explanation) and interpret a gas you type in (pH, primary problem, compensation, anion gap and delta ratio, oxygen). kPa or mmHg. Marked as a draft awaiting clinical review.
  Done when: both parts work, every practice case's answer matches its worked explanation (tested), it's public and in the sitemap and accessibility check, and the checks pass.

- [x] **43.2 APGAR score tool**
  A tool at /resources/apgar: practise scoring a newborn from a short description (the five signs, 0 to 2 each), and a scorer that adds up the five signs and says what the total means. Same layout as the ABG tool; draft awaiting clinical review.
  Done when: both parts work, practice answers match the scoring (tested), it's listed on Resources, and the checks pass.

- [x] **43.3 Bishop's score tool**
  A tool at /resources/bishop: practise scoring a cervix from a description (dilatation, length or effacement, station, consistency, position), and a scorer that totals them and says what the score means for induction. Same layout as the ABG tool; draft awaiting clinical review.
  Done when: both parts work, practice answers match the scoring (tested), it's listed on Resources, and the checks pass.

- [x] **43.4 Brighter added and removed text in edit history**
  In "What changed" on a question's edit history, the red and green highlights for removed and added text are too faint to see well, at least in dark mode (owner, 23 Dec 2026). Make them clearly visible in light and dark, keeping text contrast high enough and not relying on colour alone.
  Done when: the highlights are easy to see in both themes, text contrast passes, and the checks pass.

- [x] **43.5 Accessibility check of the tools after answering**
  The accessibility check only looks at each tool's first screen. Add a step that starts a practice case, answers it and checks the explanation screen too (ABG, then APGAR and Bishop's once they exist).
  Done when: the check covers the answered screen of each tool and finds no serious issues.

- [x] **43.6 Check everything and add follow-ups**
  Run every check (validator, pytest, lint, type-check, tests, build, a11y), update docs/STATUS.md, remind the owner about migrations to run, and add any follow-ups as new `- [ ]` tasks. Then tick this task.

## Phase 44: Practice tool tweaks (owner, 23 Dec 2026)

- [x] **44.1 Type the APGAR and Bishop's score instead of choosing it**
  In the practice part of the APGAR and Bishop's tools, the answer is a number box (APGAR 0 to 10, Bishop's 0 to 13) instead of a row of options. Out-of-range or non-number entries get a clear message, not an error.
  Done when: both tools take a typed answer, mark it right or wrong as before, the tests and accessibility check (answered screen) pass.

- [x] **44.2 ABG practice: values only, with reference ranges**
  Drop the short patient story (e.g. "A 50-year-old with liver cirrhosis who has been vomiting.") from ABG practice cases and show just the generated values. Show the reference range in brackets beside every value in the table, in the chosen unit.
  Done when: practice cases show no story, every value has its range beside it (kPa and mmHg), answers still match the explanations (tested), and the checks pass.

- [x] **44.3 "(Beta)" on the tools instead of the draft notice**
  On the Resources page and on each tool's own page, add "(Beta)" to the tool's title, and remove the "Draft, awaiting clinical review" notice (owner's decision). Keep the clinical review item in BLOCKERS.md.
  Done when: all three tools say "(Beta)" in both places, the draft notice is gone, and the checks pass.

- [x] **44.4 Check everything and add follow-ups**
  Run every check (validator, pytest, lint, type-check, tests, build, a11y), update docs/STATUS.md, and add any follow-ups as new `- [ ]` tasks. Then tick this task.

## Phase 45: Gravidity and parity tool (owner, 23 Dec 2026)

- [x] **45.1 Gravidity and parity tool**
  A tool at /resources/parity, like the others: practise working out G and P from a short obstetric history (type gravida and both parts of parity, then see each pregnancy and how it counts), and a calculator where you list pregnancies and see G and P. UK notation, G P a+b, with 24 weeks as the line; twins count as one pregnancy and one birth. Marked "(Beta)" with the clinical review in BLOCKERS.md.
  Done when: both parts work, practice answers match the explanation (tested), it's on Resources, public, in the sitemap and accessibility check (answered screen too), and the checks pass.

- [x] **45.2 Check everything and add follow-ups**
  Run every check (validator, pytest, lint, type-check, tests, build, a11y), update docs/STATUS.md, and add any follow-ups as new `- [ ]` tasks. Then tick this task.

- [x] **45.3 Find why the accessibility check once failed on /support at phone width**
  One run reported the footer links (Manifesto, Licences, Privacy) too close together on /support at 390 px; the next run passed with nothing changed. Find out whether it's the check measuring too early or a layout that really happens sometimes, and fix whichever it is.
  Done when: the cause is known and fixed, and several runs in a row pass.

## Phase 46: Line breaks in question text (owner, 24 Dec 2026)

- [x] **46.1 Keep single line breaks in questions**
  A stem like "Her observations are:" followed by BP, HR, RR and SpO₂ on their own lines showed as one run-on sentence, because single line breaks were turned into spaces. Now a single line break stays a line break (blank lines still start a new paragraph), in the stem, explanations and option explanations.
  Done when: the observations example shows one per line (tested), citations and option paragraphs still work, and the checks pass.

## Phase 47: Points within a reference (owner, 24 Dec 2026)

- [x] **47.1 Cite a particular point of a source, such as NICE recommendation 1.3.4**
  Each reference can list points: a label such as "1.3.4" and what it says. In the text, \cite[1.3.4]{1} reads "[1, 1.3.4]" and "1.3.4" links down to that point under reference 1. The editor has "Add a point" under each reference, and offers "Add what 1.3.4 says" for each point already cited in the text. Points go in the schema, the validator (labels differ within a reference), drafts, edit history and the conflict copy.
  Done when: points save, show and link (tested), the editor offers boxes for cited points, and the checks pass.

## Phase 48: Sign-up prompt at the end of the taster (owner, 24 Dec 2026)

- [x] **48.1 "Create an account so we don't show you these again"**
  At the end of the 10-question taster (/try), invite the visitor to create an account to save their progress, so they aren't shown these questions again, and say no email is needed. Today the taster saves nothing, so for that promise to be true the taster's questions should carry through sign-up (or sign-in) and count as seen, so Practise skips them. If that can't be done safely, use wording that doesn't promise it.
  Done when: the end screen has the new wording, the promise it makes is true (tested), and the checks pass.

- [x] **48.2 Check everything and add follow-ups**
  Run every check (unit tests, type check, lint, build, accessibility, validator, pytest), refresh docs/STATUS.md, and add any follow-ups found as new tasks.

## Phase 49: Colours for right and wrong on My progress (owner, 24 Dec 2026)

- [x] **49.1 Colour-code "Recent answers" on the progress page**
  Each line ("✓ Correct: …", "✗ Incorrect: …") uses the same right and wrong colours as elsewhere on the site (as after answering a question), in light and dark, keeping the tick, cross and words so it never relies on colour alone.
  Done when: both kinds of line are coloured with the site's existing styles, contrast passes in light and dark, and the checks pass.

- [x] **49.2 Check everything and add follow-ups**
  Run every check (unit tests, type check, lint, build, accessibility, validator, pytest), refresh docs/STATUS.md, and add any follow-ups found as new tasks.

## Phase 50: Custom number of questions for an exam (owner, 24 Dec 2026)

- [x] **50.1 A "Custom" choice for how many questions**
  Where an exam (and practice session) is set up, add "Custom" next to 5, 10, 20, 50 and 100: choosing it shows a number box for any count from 1 up to the session limit, checked on the server too.
  Done when: a custom count starts a session of that size (tested), out-of-range or non-numbers get a plain message, and the checks pass.

- [x] **50.2 Check everything and add follow-ups**
  Run every check (unit tests, type check, lint, build, accessibility, validator, pytest), refresh docs/STATUS.md, and add any follow-ups found as new tasks.

## Phase 51: Warn when fewer questions match than asked for (owner, 24 Dec 2026)

- [x] **51.1 "Only x questions meet your criteria"**
  When starting practice or an exam, if fewer questions match than the number asked for, don't start straight away: show a short warning, "Only x questions meeting your criteria (the criteria listed: tags, exam, difficulty, which questions) are available", with a "Continue with x questions" button, and keep the form so the choices can be changed instead.
  Done when: asking for more than match shows the warning with the right number and criteria (tested), the button starts a session of that size, asking for no more than match starts as before, and the checks pass.

- [x] **51.2 Check everything and add follow-ups**
  Run every check (unit tests, type check, lint, build, accessibility, validator, pytest), refresh docs/STATUS.md, and add any follow-ups found as new tasks.

## Phase 52: One page for tags (owner, 24 Dec 2026)

- [x] **52.1 Combine the Topics page into the Tags page**
  The Tags page is the only one needed: move anything useful from /topics into /tags, send /topics (and links to it, in the header, sitemap and elsewhere) to /tags, and remove the "Browse all tags" link from the Practise page. Individual tag pages (/topics/[tag]) keep working, so shared links don't break.
  Done when: there's one tags page, /topics redirects to it, no link points at /topics, Practise has no "Browse all tags" link, and the checks pass.

- [x] **52.2 Check everything and add follow-ups**
  Run every check (unit tests, type check, lint, build, accessibility, validator, pytest), refresh docs/STATUS.md, and add any follow-ups found as new tasks.

## Phase 53: Hide the options until asked (owner, 24 Dec 2026)

- [x] **53.1 Account setting: "Hide the answer options until I click"**
  A setting on the Account page, off by default. When on, a question shows its stem with the options folded away behind a "Show the options" button with a down arrow, so you can think of the answer first. It works on question pages and in exam mode, with the keyboard and a screen reader (the button says whether the options are shown), and the choice is remembered for the account.
  Done when: off changes nothing, on hides the options until the button is pressed (tested), the setting saves, and the checks pass.

- [x] **53.2 Check everything and add follow-ups**
  Run every check (unit tests, type check, lint, build, accessibility, validator, pytest), refresh docs/STATUS.md, and add any follow-ups found as new tasks.

## Phase 54: Exam results link to the answered question (owner, 24 Dec 2026)

- [x] **54.1 "Open this question" shows it already answered**
  After an exam, each question's link opens the question page in its answered state: the option chosen in the exam marked, the right answer shown, with the explanation and references, without answering it again (and without saving a second attempt). Replace "answer it again there to see the explanation" with wording that fits.
  Done when: the link from the results opens the answered view with the exam's choice (tested), nothing extra is saved, the question can still be answered afresh from there if wanted, and the checks pass.

- [x] **54.2 Check everything and add follow-ups**
  Run every check (unit tests, type check, lint, build, accessibility, validator, pytest), refresh docs/STATUS.md, and add any follow-ups found as new tasks.

## Phase 55: Custom sessions up to 999 questions (owner, 24 Dec 2026)

- [x] **55.1 Allow any custom number of questions below 1,000**
  The "Custom" box (50.1) takes any whole number from 1 to 999, for practice and exam mode; the server checks the same limit.
  Done when: 999 is accepted, 1,000 gets a plain message (tested), and the checks pass.

## Parked (not active: do not start these)

When you are ready for the next stage, change a bullet to `- [ ]`.

- (Everything previously parked moved into Phases 9 to 14 on 17 Nov 2026. The "opt in to unreviewed questions" setting was dropped by the owner's decision in 9.1.)
- Register "LibreMedicine" as a UK trade mark through the UK Intellectual Property Office (owner's decision, not now; 28 Nov 2026)
- Before a public launch, make error reports harder to abuse: today open reports from 3 different people take a question out of rotation, so three throwaway accounts could hide any question. Options: count only accounts older than a few days or with some activity, or have an admin confirm (owner's decision: keep as is for the invite-only beta; 28 Nov 2026)
- After the beta, review the tuning numbers in `docs/OPEN-DECISIONS.md` (rating prompt rate, quality thresholds, difficulty thresholds, report limit, save rate limit) against real usage (owner's decision, 28 Nov 2026)
- Move the difficulty (Elo) replay to a scheduled job that stores ratings, once the number of attempts makes replaying on every answer slow (found in 10.5)
- Item response theory (IRT) difficulty model to replace Elo once there are enough answers (PLAN.md, Difficulty)

Owner's ideas, 10 Dec 2026, not soon:

- Account page: a chart of your Elo rating against the number of different questions answered; hovering a point shows which question moved it, and by how much. (The server would need a small function to know which anonymous replay number is the caller.)
- (Sort button kept as it is, rather than sorting as soon as the choice changes: owner, 10 Dec 2026.)

Added in 15.2 (17 Nov 2026), from re-reading PLAN.md:

- Adaptive practice: choose questions near the user's own Elo rating ("later power adaptive practice", PLAN.md, Difficulty)
- "Verified clinician" step for reviewers, e.g. a registration number checked by an admin (PLAN.md, Trust levels)
- Second exam or country, once the owner decides (docs/OPEN-DECISIONS.md, item 6)

Found while building (17 Nov 2026):

- Privacy notice page explaining what personal data is stored (email, answers, ratings, reports) and why; needed before a public UK launch (UK GDPR)
- (Self-service account deletion moved to task 28.4 on 8 Dec 2026: the app stores require it.)
- Tell authors when someone edits their question (email or an in-app notice)
- Rate limits on reports and ratings to slow spam (saving questions is already limited to 30 an hour)
- Show measured difficulty on topic lists (needs the difficulty data on pages that are currently static)
- Extend `npm run a11y` to signed-in pages by logging in a test user against a local database
- A "resend confirmation email" link on the login page

Found during Phase 16 (17 Nov 2026):

- Tidy leftovers from the review model: the `submissions` table, the `contributor`/`reviewer` role values, the `credit_contributor` trigger and the `user_trust_stats` name (a clean-up migration)

Found during Phase 17 (17 Nov 2026):

- A short "what's new" or changelog page so beta testers can see what changed

Found during Phase 18 (18 Nov 2026):

- Warn on the Write a question form when the explanation calls the correct answer wrong (e.g. "\answerB is wrong" when B is marked correct), which can happen if the writer changes the answer after starting the template
- Small "insert placeholder" buttons beside the explanation box (\correct, \answerA…), so writers don't have to type backslashes on a phone
- Fill in `chosen_text` for attempts saved before migration 0012, using the question version that was live when each attempt was made, so early answers count in the bars

Found during Phase 19 (28 Nov 2026):

- Run `supabase/tests/rls_check.sql` against a local database in CI, so SQL changes such as 0013 are tested before the owner runs them (needs Docker and the Supabase CLI; see docs/SETUP-local-database.md)
- Offer to convert explanations in the older "B: …" line style to placeholders when a question is opened in the editor, since the editor now numbers its option boxes

Found during Phases 27 to 31 (9 Dec 2026), needing the owner's accounts or decisions:

- Google sign-in inside the apps, through the phone's browser (Google blocks it in app web views), together with Sign in with Apple, which Apple then requires (needs Google Cloud and Apple Developer setup; owner's decision)
- Push notifications (for example "someone edited your question"), which need Firebase and Apple push keys from the owner's accounts
- iPad layout and screenshots, if the owner wants the iPhone app listed for iPad too
- A donation link inside the apps, if the store rules allow it (the popup is hidden in the apps today; Apple 3.1.1 and Google Play's payments policy)

Found during Phase 33 (9 Dec 2026):

- The phone apps are paused until the website has a user base (owner's decision). The Android and iPhone projects in `mobile/` are kept as they are; building and publishing them is in BLOCKERS.md.
- A clean-up migration that drops `difficulty_votes` and `question_difficulty_votes()` (unused since 33.9), together with the review-model leftovers listed under Phase 16, so the owner runs one migration instead of two
