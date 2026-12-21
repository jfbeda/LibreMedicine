# LibreMedicine

A free, open question bank for medical students, written and checked by its users.

Created by [Jack Beda](https://www.beda.ca/jack/).

> **Status: early, not yet launched.** The web app covers the whole loop (write, answer, rate, improve), but it isn't online yet. Questions are community-written and may contain errors: they're a study aid, not clinical advice. See [docs/STATUS.md](docs/STATUS.md).

## What it is and why

Practice questions are one of the main ways medical students prepare for exams, and good question banks usually cost a subscription. LibreMedicine aims to build a large bank of good questions across every topic that stays free:

- **Anyone can contribute** a question, tagged by topic; its difficulty is measured from answers.
- **Anyone can improve any question**, with a full edit history, and poor questions sink as they're rated down or reported.
- **Everything is openly licensed**, so anyone can copy, fork or build on the bank, and it can never be locked away.

The first target exam is the UK Medical Licensing Assessment (UKMLA). Questions can carry a location tag (for example `UK`), so the bank can widen to other countries later without changing its format.

## How it works

The core loop is **write, answer, rate, improve**:

1. **Write.** Anyone signed in writes a question in a web form (with an optional image). It goes straight into the bank. Site questions are copied back into this repository so the bank stays forkable.
2. **Improve.** Anyone signed in can edit any question; every edit is kept in a public history, and anyone signed in can restore an earlier version to undo vandalism.
3. **Answer.** Logged-in users answer questions by topic and see a full explanation with references.
4. **Rate.** Users are sometimes asked how good a question was. Difficulty is measured from signed-in users' first answers, and quality ranking takes into account how many ratings a question has, not just the average. Poor questions are shown less often and then hidden. A "report an error" button flags a question, and reports from several people take it out of rotation until it's fixed.

The full design, including the reasons behind it, is in [PLAN.md](PLAN.md).

## What exists today

| Part | State |
| --- | --- |
| Question format and JSON Schema | Done: [docs/question-format.md](docs/question-format.md), [schema/question.schema.json](schema/question.schema.json) |
| Question template | Done: [questions/_template.md](questions/_template.md) |
| Validator and its tests | Done: [scripts/validate_questions.py](scripts/validate_questions.py), [scripts/tests/](scripts/tests/) |
| Questions | 33 files in [questions/](questions/), including 20 seed questions written by Claude ([docs/seed-questions.md](docs/seed-questions.md)), plus more written on the live site |
| Question quality checklist | For writers and editors: [docs/question-quality-checklist.md](docs/question-quality-checklist.md) |
| Web app | Built in [web/](web/) and live on Vercel: sign-up with a username, "try 10 questions" without an account, practice sessions you can leave and resume, community tags, question pages with keyboard shortcuts, per-option explanations and linked citations, progress (including how much of the bank you've done), ratings, difficulty, writing and editing questions (with history and images), downvoting, error reports, a feedback form, admin moderation, self-service account deletion, and a thank-you and donation prompt every 100 questions |
| Database | Migrations with row level security in [supabase/migrations/](supabase/migrations/), checked by [supabase/tests/rls_check.sql](supabase/tests/rls_check.sql). Migrations 0001 to 0021 are live; the newest, 0022 to 0025, are still to run |
| Phone apps | Android and iPhone projects in [mobile/](mobile/): see [Apps](#apps) below. Ready to build; not built or published yet |
| Setup guides for the owner | [Supabase](docs/SETUP-supabase.md), [Vercel](docs/SETUP-vercel.md), [local database](docs/SETUP-local-database.md) |
| Decisions waiting for the owner | [docs/OPEN-DECISIONS.md](docs/OPEN-DECISIONS.md) |
| Beta launch steps | [docs/BETA-CHECKLIST.md](docs/BETA-CHECKLIST.md) |

Work in progress is tracked in [TODO.md](TODO.md). Choices made along the way are logged in [DECISIONS.md](DECISIONS.md), and things waiting on the project owner are in [BLOCKERS.md](BLOCKERS.md).

## Apps

The Android and iPhone apps are a thin [Capacitor](https://capacitorjs.com) shell around the live website, so every website update reaches the apps straight away. They add offline practice, a daily practice reminder, the phone's share sheet, swipe-back and the Android back button. How to build, sign and release them is in [mobile/README.md](mobile/README.md); store listing drafts are in [docs/store/](docs/store/); why it's built this way is in [docs/MOBILE-PLAN.md](docs/MOBILE-PLAN.md).

## Repository layout

```text
questions/      One Markdown file per question (YAML front matter)
schema/         JSON Schema for a question file
scripts/        Validator and its tests
docs/           Format spec, quality checklist, seed question list, design docs, status
web/            Next.js web app (see web/README.md)
mobile/         Android and iPhone apps (see mobile/README.md)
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
| Database and login | Supabase (Postgres and Auth), email and password sign-in (Google sign-in can be switched on) |
| Question content | Markdown and YAML files in this repository |
| Hosting | Vercel and Supabase free tiers |

Questions stay as files in git so every change has a history and anyone can fork the whole bank. Answers, ratings and accounts go in the database because they change constantly.

## Medical accuracy

There's no formal review step: accuracy depends on citations and on the community fixing mistakes, and the project is too early to have a track record. In particular:

- Every question must cite its sources, or carry a `needs-reference` tag until someone adds them.
- Anyone can fix a mistake, and every change is kept in the question's history.
- Reports from several people take a question out of rotation until it's fixed; consistently low-rated questions are hidden.
- Guidance differs between countries, and questions follow the guidance for their location tag.
- Questions are a study aid, not clinical advice.

## Licences

LibreMedicine uses two licences, because questions and code are different kinds of work:

| What | Licence | File |
| --- | --- | --- |
| Questions (`questions/*.md`) | Creative Commons Attribution-ShareAlike 4.0 (CC BY-SA 4.0) | [questions/LICENSE.md](questions/LICENSE.md) |
| Code (scripts, schema, app) | GNU Affero General Public License, version 3 or later (AGPL-3.0-or-later) | [LICENSE](LICENSE) |

- **Questions, CC BY-SA 4.0:** anyone may copy and adapt the questions, but must credit the authors and keep anything they build from them under the same open licence. This keeps the bank open for good.
- **Code, AGPL-3.0-or-later:** anyone may use, study, change and share the code. Anyone who runs a modified copy as a website must also offer its source code to the people using it, so the platform stays open too, like the questions. The source of this site is at https://github.com/jfbeda/LibreMedicine.

Licence notice for the code:

```text
LibreMedicine: a free, open question bank for medical students.
Copyright (C) 2026  LibreMedicine contributors

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU Affero General Public License as published by
the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
GNU Affero General Public License for more details.

You should have received a copy of the GNU Affero General Public License
along with this program.  If not, see <https://www.gnu.org/licenses/>.

Additional term under section 7(e) of the GNU Affero General Public License:
this licence does not grant rights under trademark law to use the name
"LibreMedicine" or the LibreMedicine logo. See "The LibreMedicine name and
logo" in README.md.
```

### The LibreMedicine name and logo

The licences above cover the code and the questions. They don't cover the name "LibreMedicine" or its logo, which are kept for the official project.

- **Forks are welcome.** You may copy and change the code and questions under their licences, but a fork must use a different name and logo, and must not suggest that it is the official LibreMedicine or endorsed by it.
- **Mentioning us is fine.** Factual statements such as "based on LibreMedicine" or "questions from LibreMedicine (CC BY-SA 4.0)" are welcome, and the question licence asks you to credit the source.

## Contributing

Contributions must be your own original work. Never copy or reword questions from paid question banks, textbooks or past papers. To write a question, start from [questions/_template.md](questions/_template.md) and follow [CONTRIBUTING.md](CONTRIBUTING.md), which covers the format, the validator, editing and reporting errors.
