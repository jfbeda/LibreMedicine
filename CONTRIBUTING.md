# Contributing to LibreMedicine

Thank you for helping build a free question bank. This guide covers writing a question, checking it, improving other people's questions, and how to report mistakes.

You can write a question in two ways: with the **Write a question** form on the website (no git needed; it goes straight into the bank), or as a pull request on this repository using the steps below.

Questions are released under CC BY-SA 4.0 (see below). Code contributions are released under the same licence as the rest of the code, the GNU Affero General Public License, version 3 or later (AGPL-3.0-or-later; see [LICENSE](LICENSE)).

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
   - `options` has 4 or 5 lettered options (`A` to `D`, optionally `E`) in alphabetical order, and `answer` is exactly one of those letters.
   - `explanation` says why the answer is right **and** why each wrong option is wrong. Refer to options with placeholders (`\correct`, `\answerA` to `\answerE`) rather than bare letters, because letters change when options are re-sorted. In question files, placeholders use letters. The website editor numbers its option boxes 1 to 5 instead, so there you type `\answer1` to `\answer5`. The site converts them to letters when it saves.
   - `option_explanations` (optional) gives one reason per option, keyed by its letter. Each is shown under its option after answering, so it stays with the right option whatever letter it ends up with. On the website, each option box has its own "Why is this right or wrong?" box, and the general explanation is for the overall teaching point. If every wrong option has a reason here, the explanation may be left empty.
   - To point at a particular reference from a sentence, write `\cite{1}` (or `\cite{1, 3}` for several), using the reference's number in the `references` list (the first is 1). Readers see a linked "[1]". To add a page or section, as in LaTeX, write `\cite[p. 3]{1}`, which shows as "[1, p. 3]". To mark a claim that still needs a source, write `\cite{?}`, which shows as "[citation needed]".
   - `tags`: 1 to 5 lower-case, hyphenated tags, usually the specialty and the condition (e.g. `paediatrics`, `bronchiolitis`). Like on Stack Exchange, tags are chosen by writers and editors, so reuse ones already in the bank where you can (the site's Tags page lists them, most used first). On the website, the Tags box suggests existing tags as you type. There is no fixed list of specialties: the Topics page and Practise show the most used tags first, and every tag can be browsed and practised.
   - `location` (the region whose guidance you followed, e.g. `UK`) and `exam` (e.g. `UKMLA`) are optional.
   - `difficulty_estimate` is optional: your guess on the 1 to 5 scale in the spec. Without one, a question starts at 3 (medium) until answers measure it. The website doesn't ask for it.
   - `references` lists sources you are **certain** exist. Each needs a `title` or a `url` (a bare link is fine); `publisher`, `year`, `quote` (the exact sentence from the source that backs up the claim) and `points` (particular parts of the source, such as NICE recommendation 1.3.4, each a `label` and the `text` it says; cite one as `\cite[1.3.4]{1}`) are optional. If you have none yet, use `references: []` and add the `needs-reference` tag.
   - `original_work` must be `true` (see above).
3. **Optionally add notes for other editors** below the closing `---`, for example why you chose a distractor or which fact you are least sure of.

## Using images

A question can have one image (an ECG, an X-ray, a rash). Add it on the website: the upload removes hidden data such as where a photo was taken, and asks for the credit, which is shown under the image.

- **Your own image:** you keep the copyright and release it under CC BY-SA 4.0, like the question.
- **Someone else's image:** it must be under a licence that lets anyone reuse and change it: public domain, CC0, CC BY or CC BY-SA. Give the creator's name, the image's own page and its licence, and say what you changed (for example "cropped"). Images marked non-commercial (NC) or no-derivatives (ND), "all rights reserved" or just found through a search engine can't be used.
- **Where to look:** [Wikimedia Commons](https://commons.wikimedia.org) has many free medical images, each with its licence on its page. Take images from Commons itself, not from English Wikipedia, which also holds "fair use" images that can't be reused.
- **Patient privacy:** never use an image that could identify a patient (face, name, hospital number, dates, distinctive tattoos) unless they have given written consent for open publication.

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
- **A teaching explanation** that names its sources, so anyone can check it and students learn from it.
- **No invented facts.** Never make up statistics, guideline numbers or references.

## Improving questions

There is no review step: questions go straight into the bank, and the community keeps them accurate.

1. **Edit.** On the website, anyone signed in can edit any question (the **Edit this question** link, or **Edit question** after answering). Say briefly what you changed; every version is kept in the question's history, and anyone signed in can restore an earlier one (for example to undo vandalism).
2. **Rate.** Ratings move good questions up. Consistently low-rated questions are shown less often, then hidden from practice until someone improves them.
3. **Check.** The [question quality checklist](docs/question-quality-checklist.md) covers what makes a question accurate and fair.
4. **Pull requests** to `questions/` are still welcome. Site questions are copied into the repository with `npm run export-questions` (in `web/`).

## Reporting an error

If you think a question is wrong, out of date or unclear:

1. Open an issue on this repository with the question `id` in the title.
2. Say what is wrong and, ideally, cite the source that shows it (for example the guideline and the relevant section).
3. If you can, open a pull request with the fix.

On the website, fix it yourself with **Edit**, or use **Report an error** if you're not sure. Reports from several people take a question out of rotation until it's fixed, and admins see every report on the Moderation page.
