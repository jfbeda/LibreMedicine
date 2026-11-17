# Project status

_Last updated: 17 November 2026_

LibreMedicine's web app now covers the whole loop from PLAN.md: **practise, write, review, rate**. It is **not launched**:

- the site isn't deployed yet
- seven of the eight database migrations still need running on the live Supabase project
- **none of the 20 seed questions has been clinically reviewed**, and the project rules say nothing is publishable until a clinician has reviewed it

## What is done

| Area | What exists | Where |
| --- | --- | --- |
| Question format | Spec, JSON Schema, commented template | [question-format.md](question-format.md), [schema/](../schema/), [questions/_template.md](../questions/_template.md) |
| Validator | Python checker (schema plus extra rules) with pytest tests | [scripts/](../scripts/) |
| Seed questions | 20 original drafts, all `draft-needs-clinical-review` | [questions/](../questions/), [seed-questions.md](seed-questions.md) |
| Review pack | Checklist for clinician reviewers | [clinical-review-checklist.md](clinical-review-checklist.md) |
| Project docs | README, contributing guide, licences, manifesto, design docs | [README](../README.md), [CONTRIBUTING](../CONTRIBUTING.md), [design/](design/) |
| Accounts | Email and Google sign-in, confirmation links that work on any device, sign-out; logged-out visitors see only the public pages | [web/app/login/](../web/app/login/), [web/proxy.ts](../web/proxy.ts) |
| Practising | Practice sessions (random, by topic, high-ranking, unanswered, previously wrong, by difficulty) with results; topic browser; question pages with server-checked answers, explanations and references; "Not reviewed" / "Reviewed" tags | [web/app/practice/](../web/app/practice/), [web/app/topics/](../web/app/topics/), [web/app/questions/](../web/app/questions/) |
| Progress | Answer history, accuracy by topic (weakest first), a revisit list | [web/app/progress/](../web/app/progress/) |
| Quality and difficulty | Occasional 1–5 star rating prompt, ranked by Wilson lower bound; difficulty measured with Elo from first attempts, starting from the author's estimate and "how hard was this?" votes | [web/lib/quality/](../web/lib/quality/), [web/lib/difficulty/](../web/lib/difficulty/) |
| Writing questions | "Write a question" form with live preview and the originality confirmation; "My questions" with status, reviewer comments and editing | [web/app/submit/](../web/app/submit/), [web/app/my-questions/](../web/app/my-questions/) |
| Review | Review queue for reviewers: accept, request changes or reject; accepted questions become GitHub pull requests; "Mark as clinically reviewed" opens a PR; error reports; automatic re-review (due after 365 days, out of rotation after reports from 3 people, low-rated flags) | [web/app/review/](../web/app/review/) |
| Trust | Contributor credit on a first accepted question; reviewer suggestions; admin "People" page to change roles | [web/app/admin/people/](../web/app/admin/people/) |
| Database | 8 migrations, all with row level security, plus one SQL check script (85 checks) that rolls back | [supabase/migrations/](../supabase/migrations/), [supabase/tests/rls_check.sql](../supabase/tests/rls_check.sql) |
| Quality checks | 235 web unit tests, type-checking against the database schema, an accessibility check (axe, light and dark), GitHub Actions on every push | [.github/workflows/ci.yml](../.github/workflows/ci.yml) |

## What is not done

Not built (see PLAN.md and the Parked list in [TODO.md](../TODO.md)):

- Running the difficulty replay as a scheduled job (it runs on each answer, which is fine while small)
- An item response theory (IRT) difficulty model to replace Elo once there's enough data
- A "verified clinician" step for reviewers
- Exams other than the UKMLA

Built but not yet tried live:

- **Before any login:** the signed-in screens could only be checked by build, tests and prerendered screenshots. Practising, rating, writing, reviewing and the admin page need you to click through once the migrations are run.
- **After the migrations:** the database checks for migrations 0002–0008 have to be run in your project.
- **After connecting GitHub:** opening pull requests has only been tested against a mocked GitHub.

## What needs the owner

| Needed | Why | How |
| --- | --- | --- |
| **Run migrations 0002–0008** | Answers, ratings, written questions, reports and roles aren't saved until then (the app says so politely) | Paste each file into the Supabase SQL Editor in order, then run [rls_check.sql](../supabase/tests/rls_check.sql): it should say `ALL CHECKS PASSED` |
| **Clinical review of all 20 questions** | Nothing is publishable before it; `paeds-pyloric-stenosis-001` also needs a reference | [clinical-review-checklist.md](clinical-review-checklist.md), or the review queue on the site |
| **Email template change** | Makes confirmation links work on any device | Step 3.4 of [SETUP-supabase.md](SETUP-supabase.md) |
| **Google sign-in** | "Continue with Google" isn't set up yet | Step 4 of [SETUP-supabase.md](SETUP-supabase.md) |
| **GitHub token** (optional) | Lets accepted questions become pull requests automatically | [SETUP-github.md](SETUP-github.md) |
| **Deploy** | The site isn't online | [SETUP-vercel.md](SETUP-vercel.md) |
| **Generated database types** (optional) | Replace the hand-written types file | [SETUP-local-database.md](SETUP-local-database.md) |
| **Decisions** | Code licence (MIT vs AGPL), reviewer selection, next exam and more | [OPEN-DECISIONS.md](OPEN-DECISIONS.md) |

Everything waiting on you is also tracked in [BLOCKERS.md](../BLOCKERS.md).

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
npm run lint       # ESLint
npm test           # Vitest unit tests (235 passed)
npm run build      # production build (also re-checks every question file)
npm run a11y       # accessibility check with axe (run after build; needs Chrome)
npm run dev        # run locally at http://localhost:3000
```

The app builds and runs without Supabase keys. Login then says "Login is not set up yet" until `web/.env.local` is filled in.

### Database (Supabase SQL Editor)

Paste [supabase/tests/rls_check.sql](../supabase/tests/rls_check.sql) into the SQL Editor and run it after all migrations have been run. It should return one row, `ALL CHECKS PASSED`, and it leaves no changes behind.

### Automatically

[.github/workflows/ci.yml](../.github/workflows/ci.yml) runs the question checks and the web lint, tests and build on every push to `main` and on every pull request.
