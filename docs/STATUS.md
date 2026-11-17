# Project status

_Last updated: 17 November 2026_

LibreMedicine is at an early stage. The question format, validator and 20 draft questions exist, and the web app has a landing page, manifesto, login, a topic browser and question pages. Nothing is ready for students to use yet: **no question has been clinically reviewed**, and answers are not saved yet.

## What is done

| Area | What exists | Where |
| --- | --- | --- |
| Question format | Spec, JSON Schema, commented template | [question-format.md](question-format.md), [schema/](../schema/), [questions/_template.md](../questions/_template.md) |
| Validator | Checks every question file (schema plus extra rules), with pytest tests | [scripts/](../scripts/) |
| Seed questions | 20 original drafts across the four Phase 2 topic groups, all `draft-needs-clinical-review` | [questions/](../questions/), [seed-questions.md](seed-questions.md) |
| Review pack | Checklist for the clinician reviewer | [clinical-review-checklist.md](clinical-review-checklist.md) |
| Project docs | README, contributing guide, licences, manifesto | [README](../README.md), [CONTRIBUTING](../CONTRIBUTING.md), [LICENSE](../LICENSE), [questions/LICENSE.md](../questions/LICENSE.md) |
| Interface design | Screens, wireframes, user flows, design notes | [design/](design/) |
| Web app | Next.js 16 app: landing page (`/`), manifesto (`/manifesto`), login and sign-up with email or Google (`/login`, `/auth/callback`), sign-out in the header | [web/](../web/) |
| Questions in the app | All 20 questions load at build time (checked against the shared schema). Topic browser (`/topics`, `/topics/[tag]`) with opt-in for unreviewed drafts, and question pages (`/questions/[id]`) with an unreviewed banner, answer feedback and explanation. Answers are not saved yet | [web/lib/questions/](../web/lib/questions/), [web/app/topics/](../web/app/topics/), [web/app/questions/](../web/app/questions/) |
| Route protection | Logged-out visitors can see only `/`, `/manifesto`, `/login` and `/auth/*`; everything else redirects to login. Rule tested with Vitest | [web/proxy.ts](../web/proxy.ts), [web/lib/auth/public-paths.ts](../web/lib/auth/public-paths.ts) |
| Database | `profiles` table with roles, sign-up trigger and row level security. Run on the owner's Supabase project and checked | [supabase/migrations/0001_profiles.sql](../supabase/migrations/0001_profiles.sql), [supabase/tests/profiles_rls_check.sql](../supabase/tests/profiles_rls_check.sql) |
| Owner setup guide | Step-by-step Supabase setup | [SETUP-supabase.md](SETUP-supabase.md) |

## What is not done yet

These are listed as parked follow-up work in [TODO.md](../TODO.md):

- Recording answers (and per-user progress), the rating prompt, quality ranking and measured difficulty
- "Report an error", the submission form and the review queue
- Trust levels for reviewers

## What needs the owner

| Needed | Why | How |
| --- | --- | --- |
| **Clinical review of all 20 questions** | None may be published until a clinician checks them. `paeds-pyloric-stenosis-001` also needs a reference. | [clinical-review-checklist.md](clinical-review-checklist.md) |
| ~~Supabase project and keys~~ | Done 17 Nov 2026: project created, migration run, email login works. | [SETUP-supabase.md](SETUP-supabase.md) |
| **Google sign-in credentials** | "Continue with Google" needs a Google Cloud OAuth client. | Step 4 of [SETUP-supabase.md](SETUP-supabase.md) |
| **Code licence decision** | MIT is provisional; PLAN.md leaves MIT vs AGPL open. | [DECISIONS.md](../DECISIONS.md), [PLAN.md](../PLAN.md) |
| **Other provisional decisions** | Question licence, login methods, unreviewed visibility, first reviewers, first exam are all marked "owner to confirm". | [DECISIONS.md](../DECISIONS.md) |
| **Hosting** | The app has not been deployed. | Vercel and Supabase free tiers are planned (see [PLAN.md](../PLAN.md)) |

Open blockers are tracked in [BLOCKERS.md](../BLOCKERS.md).

## How to run each check

Last run on 17 November 2026; all passed.

### Questions (Python 3, from the repository root)

```bash
python3 -m venv .venv                              # first time only
.venv/bin/pip install -r requirements.txt          # first time only
.venv/bin/python scripts/validate_questions.py     # validate every question (20 valid)
.venv/bin/python -m pytest scripts/tests           # validator tests (15 passed)
```

### Web app (Node.js, from `web/`)

```bash
cd web
npm install        # first time only
npm run build      # production build
npm run lint       # ESLint
npm test           # Vitest unit tests (66 passed)
npm run dev        # run locally at http://localhost:3000
```

Database checks: paste [supabase/tests/profiles_rls_check.sql](../supabase/tests/profiles_rls_check.sql) into the Supabase SQL Editor and run it; it should return one row, `ALL CHECKS PASSED`, and leaves no changes.

The app builds and runs without Supabase keys. Login then shows "Login is not set up yet" until `web/.env.local` is filled in (see [SETUP-supabase.md](SETUP-supabase.md)).
