# Project status

_Last updated: 24 December 2026 (after Phase 54: exam results open each question already answered; Phase 53: an Account setting to hide the answer options until clicked; Phase 52: one Tags page instead of Topics and Tags; Phase 51: a warning with "Continue with x questions" when fewer match; Phase 50: a custom number of questions; Phase 49: coloured Recent answers on My progress; Phase 48: the taster offers to save its answers to a new account; Phase 47: citing a point of a source, such as NICE recommendation 1.3.4; Phase 46: line breaks kept in question text; Phase 45: a gravidity and parity tool on Resources; Phase 44: typed answers in APGAR and Bishop's practice, ABG practice with reference ranges and no patient stories, and the tools marked "(Beta)"; Phase 43 added our own ABG, APGAR and Bishop's score practice tools on the Resources page, and clearer edit history highlights; Phase 42 added exam choice and a default exam on the Practise page, a faster start and exam mode keyboard shortcuts; Phase 41 added support and resources pages, citation and reference improvements and drafts; the apps are paused until the site has users)_

LibreMedicine is an **open question bank**: questions go straight into the bank, anyone signed in can improve any question, and poor questions sink through ratings and error reports. There's no review step. The web app covers the whole loop (**write, answer, rate, improve**). It is **live on Vercel** (since 8 Dec 2026), with server functions in Frankfurt next to the Supabase project. Migrations 0001 to 0037 have been run on the live database, and `rls_check.sql` passes (23 Dec 2026).

## What is done

| Area | What exists | Where |
| --- | --- | --- |
| Question format | Spec, JSON Schema, commented template; options in alphabetical order; placeholders (`\correct`, `\answerA`–`\answerE` in files, `\answer1`–`\answer5` in the website editor) so explanations name the right letter after re-sorting; an optional reason for each option (`option_explanations`, 26.5); citations of references with `\cite{1}` or `\cite{1, 3}` (26.6, 41.9), `\cite{?}` for "[citation needed]" (41.4); optional location, exam, difficulty estimate and image; references need a title or a link and may quote the sentence being cited (41.5), up to 50 per question (41.8); a reference can list points such as NICE recommendation 1.3.4 with what each says, and `\cite[1.3.4]{1}` links to it (47.1) | [question-format.md](question-format.md), [schema/](../schema/), [questions/_template.md](../questions/_template.md) |
| Validator | Python checker (schema plus extra rules: option order, placeholders, per-option reasons, citations) with pytest tests | [scripts/](../scripts/) |
| Questions | 20 question files in the repository, all exported from the live site (9 Dec 2026). The 20 seed questions Claude wrote were deleted on the site by the owner, so their files went too | [questions/](../questions/) |
| Accounts and privacy | Email and password sign-in with separate "Sign in" and "Create an account" forms; a unique username chosen at sign-up (26.1, 33.6) and changeable on the Account page, with a quiet prompt for accounts without one; Google sign-in built but hidden; a plain-English privacy notice; self-service account deletion on the Account page (28.4; written questions stay, credited "Anonymous", however the account is deleted, 39.10); "Download my data" as a JSON file (39.11); sign-up without an email, sign-in by username, and adding an email later, once the service role key is set (39.13) | [web/app/login/](../web/app/login/), [web/app/account/](../web/app/account/), [web/app/privacy/](../web/app/privacy/) |
| Trying it out | "Try 10 questions without signing up" on the home page: the 10 best-rated questions, checked on the server without saving anything, then a score and a sign-up prompt (26.2); signing up (no email needed) or in from there offers to save those answers, so "Ones I haven't answered" skips them (48.1, /practice/taster) | [web/app/try/](../web/app/try/) |
| Practising | Practice sessions (any tags, all or any of them, high-ranking, unanswered, previously wrong, by difficulty) with results; your place is kept in the browser, and the header's "Practise · 3/10" link takes you back (26.4); question pages with instant results (the answer key loads while you read; the server still marks and saves every answer, 33.8) and the next question loaded in advance, keyboard shortcuts (A–E, Enter), "how others answered" bars once 5 people have, each option's reason under it, linked citations, and a note when you've answered before; incognito sessions that save nothing (39.4); exam mode with a timer, nothing revealed until the set is submitted, then the score, time and a curve of expected scores (39.14) | [web/app/practice/](../web/app/practice/), [web/app/questions/](../web/app/questions/) |
| Tags | Stack Exchange style tags: Topics (most used), a Tags page with counts, descriptions anyone can edit, synonyms and merging (admins), "Practise these questions" from any tag page | [web/app/topics/](../web/app/topics/), [web/app/tags/](../web/app/tags/) |
| Lists and progress | A Questions page (most answered first) with "Answered" marks; Progress ("You've answered 12 of 33 questions (36%)" with a bar, 26.3 and 33.2, history, accuracy by tag, revisit list); My questions (totals and top tags) | [web/app/questions/](../web/app/questions/), [web/app/progress/](../web/app/progress/), [web/app/my-questions/](../web/app/my-questions/) |
| Writing and editing | "Write a question" goes straight into the bank (1 to 5 tags with suggestions, an optional image with credit and licence, credit your username or post anonymously). The editor numbers option boxes 1 to 5, has an optional "Why is this right or wrong?" box under each option, a general explanation, numbered references with `\cite{n}` (filled in by pasting BibTeX if you like, 41.6), and a live preview that scrolls on its own on wide screens (41.3). New questions can be saved as private drafts and finished later from My questions (41.7). Anyone signed in can edit any question; every version is kept and can be restored; minor edits keep the answer percentages; simultaneous edits can't overwrite each other | [web/app/submit/](../web/app/submit/), [web/app/questions/[id]/edit/](../web/app/questions/%5Bid%5D/edit/) |
| Quality | Star ratings ranked by Wilson lower bound; low-rated questions shown less, then hidden (admins can keep one visible); error reports as flags, 3 people take a question out of rotation; difficulty measured with Elo from signed-in people's first answers (the "how hard was this?" prompt was removed in 33.9) | [web/lib/quality/](../web/lib/quality/), [web/lib/difficulty/](../web/lib/difficulty/) |
| Moderation and feedback | Admin pages: Moderation (reports, out-of-rotation, hidden and sinking questions, images needing a credit, tag merging, deleting and undeleting questions), People (roles, and suspending abusive users, 32.4) and Feedback (messages from the footer's Feedback page, with a "Done" tick, 26.7) | [web/app/moderation/](../web/app/moderation/), [web/app/admin/](../web/app/admin/), [web/app/feedback/](../web/app/feedback/) |
| Support and resources | A Support page in the footer linking to Buy Me a Coffee, with other ways to help; not shown inside the apps (41.1). A Resources page with LibreMedicine's own practice tools, marked "(Beta)" until a clinician checks them: ABG (practise on generated gases with reference ranges, or interpret one typed in, kPa or mmHg), APGAR and Bishop's score (practise by typing the score, or score one finding by finding), and gravidity and parity (practise on obstetric histories, or list pregnancies to work it out) (41.2, Phases 43 to 45) | [web/app/support/](../web/app/support/), [web/lib/resources.ts](../web/lib/resources.ts) |
| Milestone notes | After every 100th different question answered (100, 200, 300...), a one-off "You've done 100 questions so far!" dialog with the Buy Me a Coffee link, not shown inside the apps (27.1, 35.1); at the other multiples of 20, a note suggesting writing a question, linking to Write a question (36.2). Each shows once, remembered in the browser; both can be previewed from Behind the scenes | [web/components/MilestoneDialog.tsx](../web/components/MilestoneDialog.tsx), [web/lib/donate/](../web/lib/donate/) |
| Phone apps | A Capacitor shell for Android and iPhone that loads the live site, with an offline screen and offline practice (32.5), icon and splash, the share sheet, a daily practice reminder, swipe-back on iPhone and the back button on Android; the site has a web manifest, safe-area padding and app detection. Projects are ready; **not built yet** (needs Android Studio and Xcode). Build steps, signing and store listing drafts are written | [mobile/](../mobile/), [mobile/README.md](../mobile/README.md), [docs/store/](store/), [docs/MOBILE-PLAN.md](MOBILE-PLAN.md) |
| Repository sync | `npm run export-questions` copies site questions into `questions/` (skipping any that would fail the validator, and removing deleted ones), with their images copied into `questions/images/` and unused copies removed (39.12) | [web/scripts/export-questions.mjs](../web/scripts/export-questions.mjs) |
| Database | 37 migrations with row level security, and one SQL check script that rolls back | [supabase/migrations/](../supabase/migrations/), [supabase/tests/rls_check.sql](../supabase/tests/rls_check.sql) |
| Quality checks | 812 web unit tests, 41 validator tests, 5 app shell tests, type-checking against the (hand-written) database types, an accessibility check (axe, light, dark and a 390 px phone width, 27 pages, the four practice tools after answering, and the app's offline screens), GitHub Actions on every push | [.github/workflows/ci.yml](../.github/workflows/ci.yml) |

## What is not done

See the Parked list and Follow-ups in [TODO.md](../TODO.md). The main items:

- A clinician's check of the practice tools' rules and reference ranges (they're marked "(Beta)" until then)
- Running the difficulty replay as a scheduled job, and an IRT model later
- Exams other than the UKMLA
- Building, testing and publishing the phone apps (needs the owner's tools and store accounts)

Signed-in pages are checked by build, unit tests and prerendered pages only (the a11y check can't sign in), so signed-in features still need a click-through on the live site: most recently the exam results' "See the explanation" links (54.1), hiding the answer options until clicked (53.1, on the Account page), the warning when fewer questions match than asked for (51.1), a custom number of questions (50.1), the coloured Recent answers on My progress (49.1), saving the taster's answers after signing up (48.1), drafts, the default exam on the Account page, points within a reference (47.1), the sentence being cited, BibTeX paste, "[citation needed]" and the editor's separate preview scrolling.

## What needs the owner

| Needed | Why | How |
| --- | --- | --- |
| **Click through the site** | Confirm Phase 26 works while signed in | Sign up, practise, leave and resume a session, write a question with reasons and citations, send feedback |
| **Android app** | Build, try and publish | Install Android Studio, make the upload key, Google Play account; see [mobile/README.md](../mobile/README.md) and [docs/store/google-play.md](store/google-play.md) |
| **iPhone app** | Build, try and publish | Install Xcode, Apple Developer Program, a reviewer account; see [mobile/README.md](../mobile/README.md) and [docs/store/app-store.md](store/app-store.md) |
| **Email sender** | Gmail works for a small beta; a domain sender before sharing widely | Step 3b of [SETUP-supabase.md](SETUP-supabase.md) |
| **Generated database types** (optional) | Replace the hand-written types file | [SETUP-local-database.md](SETUP-local-database.md) |
| **Answer speed** (optional) | Measure on the live site | `LM_TIMINGS=1` on Vercel for a while; see [BLOCKERS.md](../BLOCKERS.md) |

Everything waiting on you is also tracked in [BLOCKERS.md](../BLOCKERS.md).

## How to run each check

Last run on 24 December 2026 (after Phase 54); all passed: 22 questions valid, 41 validator tests, lint, type-check, 812 unit tests, build, and axe with no serious issues on 27 pages, 4 answered tool screens and 3 offline app screens, in light, dark and phone width (the app shell's 5 tests weren't rerun: the apps are paused and unchanged). The SQL check script couldn't be run here (no database); the owner runs it.

### Questions (Python 3, from the repository root)

```bash
python3 -m venv .venv                              # first time only
.venv/bin/pip install -r requirements.txt          # first time only
.venv/bin/python scripts/validate_questions.py     # validate every question (22 valid)
.venv/bin/python -m pytest scripts/tests           # validator tests (40 passed)
```

### Web app (Node.js, from `web/`)

```bash
cd web
npm install              # first time only
npm run lint             # ESLint
npm test                 # Vitest unit tests (812 passed)
npm run build            # production build (also re-checks every question file)
npm run a11y             # accessibility check with axe (run after build; needs Chrome;
                         # set A11Y_APP_PORT and A11Y_SERVE_PORT if another copy is running it)
npm run export-questions # copy site questions into ../questions (then validate and commit)
npm run dev              # run locally at http://localhost:3000
```

The app builds and runs without Supabase keys (and before the newest migrations): it then uses only the question files, and login says "Login is not set up yet" until `web/.env.local` is filled in.

### Phone app shell (from `mobile/`)

```bash
cd mobile
npm install              # first time only
npm test                 # tests for the site address setting (5 passed)
```

Building the apps themselves: see [mobile/README.md](../mobile/README.md).

### Database (Supabase SQL Editor)

Paste [supabase/tests/rls_check.sql](../supabase/tests/rls_check.sql) into the SQL Editor and run it after all migrations have been run. It should return one row, `ALL CHECKS PASSED`, and it leaves no changes behind.

### Automatically

[.github/workflows/ci.yml](../.github/workflows/ci.yml) runs the question checks, the web lint, tests and build, and the app shell's tests on every push to `main` and on every pull request.
