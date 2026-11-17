# LibreMedicine

A free, open question bank for medical students, written and checked by its users.

> **Status: early, not yet launched.** The web app covers the whole loop (practise, write, review, rate), but it isn't online yet and the 20 seed questions are **unreviewed drafts**: none has been checked by a clinician, so don't use them to study or to make clinical decisions. See [docs/STATUS.md](docs/STATUS.md).

## What it is and why

Practice questions are one of the main ways medical students prepare for exams, and good question banks usually cost a subscription. LibreMedicine aims to build a large bank of good questions across every topic that stays free:

- **Anyone can contribute** a question, tagged with topic and expected difficulty.
- **Clinicians review questions** before they are shown as reviewed.
- **Everything is openly licensed**, so anyone can copy, fork or build on the bank, and it can never be locked away.

The first target exam is the UK Medical Licensing Assessment (UKMLA). Every question also carries a location tag (for example `UK`), so the bank can widen to other countries later without changing its format.

## How it works

The core loop is **submit, review, answer, rate**:

1. **Submit.** A contributor writes a question in a web form. Once a reviewer accepts it, the app opens a pull request adding it to this repository, so nobody needs to know git.
2. **Review.** A trusted reviewer checks it against current guidance and approves it, or asks for changes. Each question records when it was last reviewed, and old reviews come back for re-checking because guidelines change.
3. **Answer.** Logged-in users answer questions by topic and see a full explanation with references.
4. **Rate.** Users are sometimes asked how good and how hard a question was. Difficulty is measured mainly from answer data, and quality ranking takes into account how many ratings a question has, not just the average. A "report an error" button sends a question back to review.

The full design, including the reasons behind it, is in [PLAN.md](PLAN.md).

## What exists today

| Part | State |
| --- | --- |
| Question format and JSON Schema | Done: [docs/question-format.md](docs/question-format.md), [schema/question.schema.json](schema/question.schema.json) |
| Question template | Done: [questions/_template.md](questions/_template.md) |
| Validator and its tests | Done: [scripts/validate_questions.py](scripts/validate_questions.py), [scripts/tests/](scripts/tests/) |
| Seed questions | 20 drafts, **all unreviewed**: [docs/seed-questions.md](docs/seed-questions.md) |
| Clinical review checklist | Done: [docs/question-quality-checklist.md](docs/question-quality-checklist.md) |
| Web app | Built in [web/](web/): login, practice sessions, topic browser, question pages, progress, ratings, difficulty, writing questions, error reports, review queue and trust levels. Not deployed yet |
| Database | Migrations with row level security in [supabase/migrations/](supabase/migrations/), checked by [supabase/tests/rls_check.sql](supabase/tests/rls_check.sql). Only the first migration has been run on the live project so far |
| Setup guides for the owner | [Supabase](docs/SETUP-supabase.md), [GitHub](docs/SETUP-github.md), [Vercel](docs/SETUP-vercel.md), [local database](docs/SETUP-local-database.md) |
| Decisions waiting for the owner | [docs/OPEN-DECISIONS.md](docs/OPEN-DECISIONS.md) |

Work in progress is tracked in [TODO.md](TODO.md). Choices made along the way are logged in [DECISIONS.md](DECISIONS.md), and things waiting on the project owner are in [BLOCKERS.md](BLOCKERS.md).

## Repository layout

```text
questions/      One Markdown file per question (YAML front matter)
schema/         JSON Schema for a question file
scripts/        Validator and its tests
docs/           Format spec, review checklist, seed question list, design docs, status
web/            Next.js web app (see web/README.md)
supabase/       Database migrations and security checks
.github/        Automatic checks on every push (GitHub Actions)
PLAN.md         Project plan
```

## Checking the questions

You need Python 3. From the repository root:

```bash
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/python scripts/validate_questions.py   # check every question
.venv/bin/python -m pytest scripts/tests         # test the validator
```

More detail is in the "Running checks" section of [docs/question-format.md](docs/question-format.md#running-checks). Web app checks are in [docs/STATUS.md](docs/STATUS.md#how-to-run-each-check).

## Planned stack

This is a proposal and may change.

| Part | Choice |
| --- | --- |
| Web app | Next.js (TypeScript) |
| Database and login | Supabase (Postgres and Auth), email and Google sign-in |
| Question content | Markdown and YAML files in this repository |
| Hosting | Vercel and Supabase free tiers |

Questions stay as files in git so every change has a history and anyone can fork the whole bank. Answers, ratings and accounts go in the database because they change constantly.

## Medical accuracy

Accuracy depends on review, and the project is too early to have a track record. In particular:

- Every question must cite its sources, or carry a `needs-reference` tag until someone adds them.
- New questions are marked `draft-needs-clinical-review` until a reviewer approves them.
- Guidance differs between countries, and questions follow the guidance for their location tag.
- Questions are a study aid, not clinical advice.

## Licences

LibreMedicine uses two licences, because questions and code are different kinds of work:

| What | Licence | File |
| --- | --- | --- |
| Questions (`questions/*.md`) | Creative Commons Attribution-ShareAlike 4.0 (CC BY-SA 4.0) | [questions/LICENSE.md](questions/LICENSE.md) |
| Code (scripts, schema, app) | MIT, **provisional** | [LICENSE](LICENSE) |

- **Questions, CC BY-SA 4.0:** anyone may copy and adapt the questions, but must credit the authors and keep anything they build from them under the same open licence. This keeps the bank open for good.
- **Code, MIT:** a simple, permissive licence. It is **not final**: the project owner still needs to choose between MIT and AGPL. AGPL would also require anyone running a modified copy as a website to share their changes. See [PLAN.md](PLAN.md) and [DECISIONS.md](DECISIONS.md).

## Contributing

Contributions must be your own original work. Never copy or reword questions from paid question banks, textbooks or past papers. To write a question, start from [questions/_template.md](questions/_template.md) and follow [CONTRIBUTING.md](CONTRIBUTING.md), which covers the format, the validator, review and reporting errors.
