# Project status

_Last updated: 28 November 2026 (after Phase 19: minor edits and editor improvements)_

LibreMedicine is an **open question bank**: questions go straight into the bank, anyone signed in can improve any question, and poor questions sink through ratings and error reports. There's no review step. The web app covers the whole loop (**write, answer, rate, improve**) and is ready for a small invite-only beta once the owner works through [BETA-CHECKLIST.md](BETA-CHECKLIST.md). It isn't deployed yet. Migrations 0001 to 0012 have been run on the live Supabase project and the database checks pass; 0013 (minor edits) is new and still to run.

## What is done

| Area | What exists | Where |
| --- | --- | --- |
| Question format | Spec, JSON Schema, commented template; options in alphabetical order; placeholders (`\correct`, `\answerA`–`\answerE` in files, `\answer1`–`\answer5` in the website editor) so explanations name the right letter after re-sorting; optional location, exam and image; references need a title or a link (publisher and year optional) | [question-format.md](question-format.md), [schema/](../schema/), [questions/_template.md](../questions/_template.md) |
| Validator | Python checker (schema plus extra rules, including option order) with pytest tests | [scripts/](../scripts/) |
| Seed questions | 20 original questions written by Claude (they keep `status: draft-needs-clinical-review`, a project rule), open to editing | [questions/](../questions/), [seed-questions.md](seed-questions.md) |
| Accounts and privacy | Email and password sign-in (Google sign-in built but hidden until `NEXT_PUBLIC_GOOGLE_LOGIN=true`), confirmation links that work on any device, a username on the Account page; a plain-English privacy notice; account deletion by request; a community-written disclaimer on every page | [web/app/login/](../web/app/login/), [web/app/account/](../web/app/account/), [web/app/privacy/](../web/app/privacy/) |
| Practising | Practice sessions (random, by any tag, high-ranking, unanswered, previously wrong, by difficulty) with results, and a Start button at the top and bottom of the form; question pages with server-checked answers and explanations, and bars showing how others answered once 5 people have | [web/app/practice/](../web/app/practice/), [web/app/questions/](../web/app/questions/) |
| Community tags (Phase 20) | Stack Exchange style tags chosen by writers and editors. Topics page with featured Specialties plus Top tags (the most used other tags, worked out from usage); a Tags page listing every tag with its count and a filter box; a ranked question list for any tag; the same two groups on Practise | [web/app/topics/](../web/app/topics/), [web/app/tags/](../web/app/tags/), [web/lib/questions/tags.ts](../web/lib/questions/tags.ts) |
| Progress | Answer history, accuracy by featured specialty, a revisit list | [web/app/progress/](../web/app/progress/) |
| Writing and editing | "Write a question" goes straight into the bank, with an explanation template to fill in (1 to 5 tags with suggestions from the bank, optional exam, location and one image up to 1 MB; credit your username or post anonymously). The editor numbers option boxes 1 to 5. Anyone signed in can edit any question; every version is kept, and anyone signed in can restore an earlier one (admins only until migration 0015 runs). A "Minor edit" option (typos, wording) needs no summary, is marked in the history and keeps the answer percentages. Edit links after answering and in the rating panel | [web/app/submit/](../web/app/submit/), [web/app/questions/[id]/edit/](../web/app/questions/%5Bid%5D/edit/) |
| Quality | Star ratings ranked by Wilson lower bound; low-rated questions shown less, then hidden (admins can keep one visible); error reports as flags, 3 people take a question out of rotation; difficulty measured with Elo | [web/lib/quality/](../web/lib/quality/), [web/lib/difficulty/](../web/lib/difficulty/) |
| Moderation | Admin pages: Moderation (reports, out-of-rotation, hidden and sinking questions) and People (roles) | [web/app/moderation/](../web/app/moderation/), [web/app/admin/people/](../web/app/admin/people/) |
| Repository sync | `npm run export-questions` copies site questions into `questions/` | [web/scripts/export-questions.mjs](../web/scripts/export-questions.mjs) |
| Database | 15 migrations with row level security, and one SQL check script that rolls back (now including minor edits, image clean-up and restore for all) | [supabase/migrations/](../supabase/migrations/), [supabase/tests/rls_check.sql](../supabase/tests/rls_check.sql) |
| Images (Phase 21) | Every image carries its credit and licence (own work under CC BY-SA 4.0, or someone else's image under a reuse-and-change licence), shown under the image; a patient-privacy confirmation; hidden data (GPS, dates, camera) removed and large photos shrunk in the browser; replaced or removed images deleted; admins can remove any image | [web/lib/images/](../web/lib/images/), [web/app/submit/ImageUpload.tsx](../web/app/submit/ImageUpload.tsx) |
| Quality checks | 361 web unit tests, 33 validator tests, type-checking against the database schema, an accessibility check (axe, light and dark), GitHub Actions on every push | [.github/workflows/ci.yml](../.github/workflows/ci.yml) |

## What is not done

See the Parked list in [TODO.md](../TODO.md). The main items:

- Copying uploaded images into the repository when exporting, and clearing out images that are no longer used
- Running the difficulty replay as a scheduled job, and an IRT model later
- Self-service account deletion (for now it's by email, with the steps in the beta checklist)
- Exams other than the UKMLA

Their migrations are now live, but these haven't been clicked through on the real site yet: writing straight into the bank, editing and history, ranking by ratings, hiding, image upload, the export script, the "how others answered" bars, and (once 0013 runs) minor edits. The signed-in pages have only been checked by build, tests and prerendered screenshots, so a click-through is still needed.

## What needs the owner

| Needed | Why | How |
| --- | --- | --- |
| **Run migration 0013** | Minor edits save as normal edits and don't keep the percentages until it runs | Step 1 of [BETA-CHECKLIST.md](BETA-CHECKLIST.md) |
| **Run migrations 0014 and 0015** | Old image files are only fully cleaned up, and everyone can restore versions, once they run | [BLOCKERS.md](../BLOCKERS.md) |
| **Licence text** | 21.1 (AGPL-3.0) and 21.2 (name policy) wait for the official licence file | [BLOCKERS.md](../BLOCKERS.md) |
| **Work through the beta checklist** | Everything below, in order, plus moderation and deletion-request steps | [BETA-CHECKLIST.md](BETA-CHECKLIST.md) |
| **Click through the site** | Confirm the new features work while signed in | See the walkthrough in the chat, or try Write, Edit, History, Practise and Moderation |
| **Contact email** | Shown on the Privacy and Account pages for questions and deletion requests | `NEXT_PUBLIC_CONTACT_EMAIL` in `web/.env.local` and on Vercel |
| **Email sender (SMTP)** | The built-in sender can't cope with real sign-ups | Step 3b of [SETUP-supabase.md](SETUP-supabase.md) |
| **Email template change** | Makes confirmation links work on any device | Step 3.4 of [SETUP-supabase.md](SETUP-supabase.md) |
| **Google sign-in** (optional) | Hidden for now (email-only, 21.4); switch on later if wanted | Step 4 of [SETUP-supabase.md](SETUP-supabase.md) |
| **Deploy** | The site isn't online | [SETUP-vercel.md](SETUP-vercel.md) |
| **Generated database types** (optional) | Replace the hand-written types file | [SETUP-local-database.md](SETUP-local-database.md) |
| **Decisions** | Code licence (MIT vs AGPL), next exam, tuning numbers | [OPEN-DECISIONS.md](OPEN-DECISIONS.md) |
| **Manifesto** | Make sure it's ready before strangers read it (you're editing it) | [web/content/manifesto.md](../web/content/manifesto.md) |

Everything waiting on you is also tracked in [BLOCKERS.md](../BLOCKERS.md).

## How to run each check

Last run on 28 November 2026 (after 21.3 to 21.5); all passed: 20 questions valid, 33 validator tests, lint, type-check, 361 unit tests, build, and axe with no serious issues on 14 pages in light and dark. The SQL check script couldn't be run here (no database); the owner runs it.

### Questions (Python 3, from the repository root)

```bash
python3 -m venv .venv                              # first time only
.venv/bin/pip install -r requirements.txt          # first time only
.venv/bin/python scripts/validate_questions.py     # validate every question (20 valid)
.venv/bin/python -m pytest scripts/tests           # validator tests (33 passed)
```

### Web app (Node.js, from `web/`)

```bash
cd web
npm install              # first time only
npm run lint             # ESLint
npm test                 # Vitest unit tests (361 passed)
npm run build            # production build (also re-checks every question file)
npm run a11y             # accessibility check with axe (run after build; needs Chrome;
                         # set A11Y_APP_PORT and A11Y_SERVE_PORT if another copy is running it)
npm run export-questions # copy site questions into ../questions (then validate and commit)
npm run dev              # run locally at http://localhost:3000
```

The app builds and runs without Supabase keys (and before the newest migrations): it then uses only the question files, and login says "Login is not set up yet" until `web/.env.local` is filled in.

### Database (Supabase SQL Editor)

Paste [supabase/tests/rls_check.sql](../supabase/tests/rls_check.sql) into the SQL Editor and run it after all migrations have been run. It should return one row, `ALL CHECKS PASSED`, and it leaves no changes behind.

### Automatically

[.github/workflows/ci.yml](../.github/workflows/ci.yml) runs the question checks and the web lint, tests and build on every push to `main` and on every pull request.
