# Contributing to LibreMedicine

Thank you for helping build a free question bank. This guide covers writing a question, checking it, what happens in review, and how to report mistakes.

You can write a question in two ways: with the **Write a question** form on the website (no git needed; accepted questions become pull requests automatically), or as a pull request on this repository using the steps below.

## Originality rules (read first)

**Every question must be your own original work.**

- Never copy a question from a paid question bank, a textbook, a past paper or any other source.
- Never reword, paraphrase or "change the numbers" on someone else's question. A reworded question is still a copy and is a copyright problem that could get the whole project taken down.
- You may use guidelines and textbooks to check **facts**. Write the vignette, options and explanation in your own words, and cite the guideline you used.
- If you are unsure whether something counts as copying, do not submit it.

### Contributor confirmation

By setting `original_work: true` in a question file, you confirm:

> This question is my own original work. It is not copied or reworded from any question bank, textbook or past paper. I release it under the Creative Commons Attribution-ShareAlike 4.0 International licence (CC BY-SA 4.0).

The validator rejects any question where `original_work` is not `true`.

## Writing a question

The full format is in [docs/question-format.md](docs/question-format.md). In short:

1. **Copy the template.** Copy [questions/_template.md](questions/_template.md) to `questions/<your-id>.md`. The filename must equal the `id` field, for example `questions/cardio-af-rate-control-001.md`.
2. **Fill in every field.** The template has a comment for each one. Key points:
   - `status` stays `draft-needs-clinical-review`. Only a reviewer changes it.
   - `options` has 4 or 5 lettered options (`A` to `D`, optionally `E`) in alphabetical order, and `answer` is exactly one of those letters.
   - `explanation` says why the answer is right **and** why each wrong option is wrong.
   - `location` is the region whose guidance you followed (currently `UK`) and `exam` is the target exam (currently `UKMLA`).
   - `difficulty_estimate` is your guess on the 1 to 5 scale in the spec.
   - `references` lists sources you are **certain** exist. If you have none yet, use `references: []` and add the `needs-reference` tag.
   - `original_work` must be `true` (see above).
   - `last_reviewed` stays `null`.
3. **Optionally add reviewer notes** below the closing `---`, for example why you chose a distractor or which fact you are least sure of.

## Checking your question

You need Python 3. From the repository root, the first time only:

```bash
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
```

Then run:

```bash
.venv/bin/python scripts/validate_questions.py
```

It prints `OK` when every question is valid, or lists each problem. Fix them all before opening a pull request. If you change the validator itself, also run `.venv/bin/python -m pytest scripts/tests`.

## What makes a good question

- **One clearly best answer** under current guidance for the stated location, with no "trick" options.
- **A realistic vignette** with the information needed to answer: age, setting, key history, examination findings and results with units.
- **Plausible distractors**: wrong options that a student who has not mastered the topic might choose, short and parallel in form (all drugs, all investigations, and so on).
- **Tests a decision**, such as the next step, the best treatment or the most likely diagnosis, rather than an isolated fact.
- **A teaching explanation** that names its sources, so reviewers can check it and students learn from it.
- **No invented facts.** Never make up statistics, guideline numbers or references.

## How review works

1. Open a pull request with your question.
2. A reviewer checks it against the [clinical review checklist](docs/question-quality-checklist.md): factual accuracy against current guidance, one best answer, plausible distractors, a correct explanation, real references, original wording and a sensible difficulty.
3. The reviewer either asks for changes or approves it. On approval, they set `status: reviewed` and `last_reviewed` to the review date.
4. Reviewers are chosen by the project's admins (a provisional decision, see [DECISIONS.md](DECISIONS.md)). Contributors are credited automatically when their first question is accepted, and people who write several accepted questions and make accurate error reports are suggested to admins as reviewers.
5. Reviewed questions are re-checked when their review date gets old, because guidelines change.

You cannot review your own question.

## Reporting an error

If you think a question is wrong, out of date or unclear:

1. Open an issue on this repository with the question `id` in the title.
2. Say what is wrong and, ideally, cite the source that shows it (for example the guideline and the relevant section).
3. If you can, open a pull request with the fix.

On the website, use the **Report an error** button on the question. A confirmed error sends the question back for review, and reports from several people take it out of rotation until it's checked.
