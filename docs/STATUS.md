# Project status

_Last updated: 18 November 2026 (after Phase 18: practice, explanation placeholders and answer statistics)_

LibreMedicine is an **open question bank**: questions go straight into the bank, anyone signed in can improve any question, and poor questions sink through ratings and error reports. There's no review step. The web app covers the whole loop (**write, answer, rate, improve**) and is ready for a small invite-only beta once the owner works through [BETA-CHECKLIST.md](BETA-CHECKLIST.md). It isn't deployed yet, and migration 0012 (plus 0009–0011, if not run yet) needs running on the live Supabase project.

## What is done

| Area | What exists | Where |
| --- | --- | --- |
| Question format | Spec, JSON Schema, commented template; options in alphabetical order; placeholders (`\correct`, `\answerA`–`\answerE`) so explanations name the right letter after re-sorting; optional location, exam and image | [question-format.md](question-format.md), [schema/](../schema/), [questions/_template.md](../questions/_template.md) |
| Validator | Python checker (schema plus extra rules, including option order) with pytest tests | [scripts/](../scripts/) |
| Seed questions | 20 original questions written by Claude (they keep `status: draft-needs-clinical-review`, a project rule), open to editing | [questions/](../questions/), [seed-questions.md](seed-questions.md) |
| Accounts and privacy | Email and Google sign-in, confirmation links that work on any device, a username on the Account page; a plain-English privacy notice; account deletion by request; a community-written disclaimer on every page | [web/app/login/](../web/app/login/), [web/app/account/](../web/app/account/), [web/app/privacy/](../web/app/privacy/) |
| Practising | Practice sessions (random, by topic, high-ranking, unanswered, previously wrong, by difficulty) with results, and a Start button at the top and bottom of the form; topic browser ranked by quality; question pages with server-checked answers and explanations, and bars showing how others answered once 5 people have | [web/app/practice/](../web/app/practice/), [web/app/topics/](../web/app/topics/), [web/app/questions/](../web/app/questions/) |
| Progress | Answer history, accuracy by topic, a revisit list | [web/app/progress/](../web/app/progress/) |
| Writing and editing | "Write a question" goes straight into the bank, with an explanation template to fill in (optional topic, exam, location and one image up to 1 MB; credit your username or post anonymously). Anyone signed in can edit any question; every version is kept, with admin restore. Edit links after answering and in the rating panel | [web/app/submit/](../web/app/submit/), [web/app/questions/[id]/edit/](../web/app/questions/%5Bid%5D/edit/) |
| Quality | Star ratings ranked by Wilson lower bound; low-rated questions shown less, then hidden (admins can keep one visible); error reports as flags, 3 people take a question out of rotation; difficulty measured with Elo | [web/lib/quality/](../web/lib/quality/), [web/lib/difficulty/](../web/lib/difficulty/) |
| Moderation | Admin pages: Moderation (reports, out-of-rotation, hidden and sinking questions) and People (roles) | [web/app/moderation/](../web/app/moderation/), [web/app/admin/people/](../web/app/admin/people/) |
| Repository sync | `npm run export-questions` copies site questions into `questions/` | [web/scripts/export-questions.mjs](../web/scripts/export-questions.mjs) |
| Database | 12 migrations with row level security, and one SQL check script (121 checks) that rolls back | [supabase/migrations/](../supabase/migrations/), [supabase/tests/rls_check.sql](../supabase/tests/rls_check.sql) |
| Quality checks | 287 web unit tests, 21 validator tests, type-checking against the database schema, an accessibility check (axe, light and dark), GitHub Actions on every push | [.github/workflows/ci.yml](../.github/workflows/ci.yml) |

## What is not done

See the Parked list in [TODO.md](../TODO.md). The main items:

- Copying uploaded images into the repository when exporting, and clearing out images that are no longer used
- Running the difficulty replay as a scheduled job, and an IRT model later
- Self-service account deletion (for now it's by email, with the steps in the beta checklist)
- Exams other than the UKMLA

Built but not yet tried live: writing straight into the bank, editing and history, ranking by ratings, hiding, image upload and the export script (migrations 0009–0011), and the "how others answered" bars (migration 0012). The signed-in pages have only been checked by build, tests and prerendered screenshots, so a click-through is still needed.

## What needs the owner

| Needed | Why | How |
| --- | --- | --- |
| **Work through the beta checklist** | Everything below, in order, plus moderation and deletion-request steps | [BETA-CHECKLIST.md](BETA-CHECKLIST.md) |
| **Run migration 0012** (and 0009–0011 if not done yet) | Writing, editing, ranking and images depend on 0009–0011; the answer bars on 0012 | Paste each file into the Supabase SQL Editor in order, then run [rls_check.sql](../supabase/tests/rls_check.sql): it should say `ALL CHECKS PASSED` |
| **Click through the site** | Confirm the new features work while signed in | See the walkthrough in the chat, or try Write, Edit, History, Practise and Moderation |
| **Contact email** | Shown on the Privacy and Account pages for questions and deletion requests | `NEXT_PUBLIC_CONTACT_EMAIL` in `web/.env.local` and on Vercel |
| **Email sender (SMTP)** | The built-in sender can't cope with real sign-ups | Step 3b of [SETUP-supabase.md](SETUP-supabase.md) |
| **Email template change** | Makes confirmation links work on any device | Step 3.4 of [SETUP-supabase.md](SETUP-supabase.md) |
| **Google sign-in** | "Continue with Google" isn't set up yet | Step 4 of [SETUP-supabase.md](SETUP-supabase.md) |
| **Deploy** | The site isn't online | [SETUP-vercel.md](SETUP-vercel.md) |
| **Generated database types** (optional) | Replace the hand-written types file | [SETUP-local-database.md](SETUP-local-database.md) |
| **Decisions** | Code licence (MIT vs AGPL), next exam, tuning numbers | [OPEN-DECISIONS.md](OPEN-DECISIONS.md) |
| **Manifesto** | Unfinished sentence, review wording, a claim about other banks | [manifesto-notes.md](manifesto-notes.md) |

Everything waiting on you is also tracked in [BLOCKERS.md](../BLOCKERS.md).

## How to run each check

Last run on 17 November 2026; all passed.

### Questions (Python 3, from the repository root)

```bash
python3 -m venv .venv                              # first time only
.venv/bin/pip install -r requirements.txt          # first time only
.venv/bin/python scripts/validate_questions.py     # validate every question (20 valid)
.venv/bin/python -m pytest scripts/tests           # validator tests (20 passed)
```

### Web app (Node.js, from `web/`)

```bash
cd web
npm install              # first time only
npm run lint             # ESLint
npm test                 # Vitest unit tests (270 passed)
npm run build            # production build (also re-checks every question file)
npm run a11y             # accessibility check with axe (run after build; needs Chrome)
npm run export-questions # copy site questions into ../questions (then validate and commit)
npm run dev              # run locally at http://localhost:3000
```

The app builds and runs without Supabase keys (and before the newest migrations): it then uses only the question files, and login says "Login is not set up yet" until `web/.env.local` is filled in.

### Database (Supabase SQL Editor)

Paste [supabase/tests/rls_check.sql](../supabase/tests/rls_check.sql) into the SQL Editor and run it after all migrations have been run. It should return one row, `ALL CHECKS PASSED`, and it leaves no changes behind.

### Automatically

[.github/workflows/ci.yml](../.github/workflows/ci.yml) runs the question checks and the web lint, tests and build on every push to `main` and on every pull request.
