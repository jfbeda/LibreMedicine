# Question format

_Format version 1. Last updated: 17 November 2026._

Every LibreMedicine question is **one Markdown file** in `questions/`. The file has two parts:

1. **YAML front matter** between two `---` lines. This holds every field listed below and is what the validator checks.
2. **An optional Markdown body** after the closing `---`. Use it for notes to other editors (for example, why you chose a distractor). It is not shown to people answering the question and is not validated.

The machine-readable version of this spec is [`schema/question.schema.json`](../schema/question.schema.json). A blank, commented starting point is [`questions/_template.md`](../questions/_template.md).

## File naming

- The filename is the question's `id` plus `.md`, for example `questions/cardio-af-rate-control-001.md`.
- Files whose names start with `_` (such as `_template.md`) are ignored by the validator, as are `LICENSE.md` and `README.md`.

## Fields

All fields are required unless marked optional. No other fields are allowed.

| Field | Type | Required | Allowed values and rules |
| --- | --- | --- | --- |
| `id` | string | yes | Lowercase letters, digits and single hyphens (`^[a-z0-9]+(-[a-z0-9]+)*$`), 3 to 80 characters. Must be unique across the bank and must equal the filename without `.md`. Suggested pattern: `<area>-<short-topic>-<nnn>`. |
| `format_version` | integer | yes | Must be `1` for this version of the spec. |
| `status` | string | no | Optional, from the earlier review model: `draft-needs-clinical-review` or `reviewed`. The bank no longer has a review step, so new questions can leave it out. Questions written by Claude still carry `draft-needs-clinical-review` (project rule). |
| `stem` | string | yes | The clinical vignette and the question being asked. Non-empty. Use a YAML block scalar (`|`) for multiple lines. |
| `options` | mapping | yes | 4 or 5 answer options keyed by capital letter. Keys `A`, `B`, `C`, `D` are required; `E` is optional; no other keys. Each value is a non-empty string. Options must be in **alphabetical order** (ignoring case, numbers compared as numbers, so "2 mg" before "10 mg"); re-letter them and update `answer` to match. In the explanation, start each option's paragraph with its letter (`A: …`). |
| `answer` | string | yes | Exactly one letter, `A` to `E`, which must be one of the keys in `options`. Single best answer only. |
| `explanation` | string | yes | The teaching point: why the answer is right, and (unless `option_explanations` covers it) why each wrong option is wrong. Non-empty. Use a block scalar (`|`). Refer to options with placeholders, not bare letters (see below). |
| `option_explanations` | mapping | no | Why each option is right or wrong, keyed by option letter like `options` (`A: …`). Each key must be one of the question's options; each value is a non-empty string and may use placeholders. Any option can be left out. Shown under that option after answering (see below). |
| `tags` | list of strings | yes | At least one tag. Lowercase kebab-case (`^[a-z0-9]+(-[a-z0-9]+)*$`), no duplicates. Tags are chosen by the community, Stack Exchange style: usually the specialty (e.g. `paediatrics`) and the condition (e.g. `bronchiolitis`). Reuse existing tags where you can (see the Tags page on the site). The website editor allows 1 to 5 tags of up to 35 characters. The special tag `needs-reference` marks a question with no references yet; the site adds and removes it automatically and it doesn't count towards the 5. |
| `location` | string | no | Leave out if the question isn't tied to one region. Region whose guidance the question follows, as an upper-case code of 2 to 5 letters. Current value: `UK`. Others will follow (e.g. `US`, `AU`). |
| `exam` | string | no | Leave out if it isn't aimed at one exam. Exam the question targets, upper-case letters, digits and hyphens (`^[A-Z0-9-]+$`). Current values: `UKMLA`, and `GENERAL` for a question that isn't aimed at one exam (the same as leaving it out; such questions are included in every exam's practice unless the person unticks "Include general questions"). |
| `difficulty_estimate` | integer | no | Author's estimate on a **1 to 5 scale** (see below). It is only a starting point; real difficulty is measured from answers. Without one, a question starts at 3 (medium). The site's form no longer asks for it (task 24.3), but keeps an existing value when a question is edited. |
| `references` | list of objects | yes | Sources supporting the answer. May be an empty list `[]` **only if** `tags` includes `needs-reference`. Each item has a `title` (string) or a `url` (string, `https://...`), or both, and optionally `publisher` (string), `year` (integer) and `quote` (string, up to 1,000 characters: the exact sentence from the source that supports the claim, shown in quotation marks under the reference) and `points` (a list of particular parts of the source, such as NICE recommendation 1.3.4: each has a `label`, such as `1.3.4`, up to 40 characters and different from the reference's other labels, and a `text`, up to 1,000 characters, saying what it says; up to 30 per reference). A citation whose note matches a point's label, such as `\cite[1.3.4]{1}`, links to that point, which is shown under the reference. A publisher or year alone isn't enough to identify a source. On screen, a reference without a title shows its link as the text, and missing parts are simply left out. Only cite sources you are certain exist. |
| `author` | string | yes | Name or handle of the person who wrote the question, or `Anonymous` if they chose not to be credited. Non-empty. |
| `image` | mapping | no | One optional image shown below the stem, with its credit and licence. Required inside it: `url` (an `https://` address; on the website, images are uploaded to the project's storage, JPEG, PNG or WebP up to 1 MB, with hidden data such as GPS location removed), `source` (`own-work` or `external`), `author` (for own work, the writer's username or `Anonymous`; otherwise the creator's name as the source gives it), `licence` (one of `public-domain`, `CC0-1.0`, `CC-BY-2.0`, `CC-BY-2.5`, `CC-BY-3.0`, `CC-BY-4.0`, `CC-BY-SA-2.0`, `CC-BY-SA-2.5`, `CC-BY-SA-3.0`, `CC-BY-SA-4.0`; own work is always `CC-BY-SA-4.0`) and `privacy_confirmed: true` (nothing in the image could identify a patient, or they gave written consent for open publication). For `external` images, `source_url` (the image's own `https://` page, e.g. on Wikimedia Commons) is also required. Optional: `title` and `changes` (what you changed, e.g. "cropped, arrows added", which CC 4.0 asks you to state). `file` is written by `npm run export-questions`, not by hand: the repository's copy of the image, relative to `questions/` (e.g. `images/<id>-<name>.jpg`); the validator checks it exists, and the site always shows `url`. There is no image description: every question image is read out to screen readers as "Image for this question", because descriptions tended to give the answer away, so the stem must describe anything needed to answer. An `alt` field from older files is still accepted (up to 300 characters) but isn't shown. Non-commercial (NC), no-derivatives (ND) and all-rights-reserved images can't be used, because questions can be reused and changed by anyone. GFDL-only images are left out too. The credit is shown under the image. |
| `original_work` | boolean | yes | Must be `true`. By setting it, the contributor confirms the question is their own original work, not copied or reworded from any question bank, textbook or past paper, and that they release it under CC BY-SA 4.0. |
| `last_reviewed` | date or null | no | Optional, from the earlier review model: a date as `YYYY-MM-DD`, or `null`. Must be a date if `status` is `reviewed`. |

### Referring to options in the explanation

Options are kept in alphabetical order, so their letters change when an option is added or reworded. A bare letter in a sentence ("Answer B is wrong") can end up pointing at the wrong option, so use a placeholder:

| Placeholder | Becomes |
|---|---|
| `\correct` | the letter of the correct answer |
| `\answerA` to `\answerE` | the letter of that option |

For example, `\answerC is wrong because it is second line.` shows as "C is wrong because…", and if the options are re-lettered, the placeholder is rewritten to follow its option. A placeholder must name an option that exists, and anything else that starts `\answer` or `\correct` is reported as a typo by the validator and the website. The older style, a line starting with the letter and a colon (`C: …`), is still re-lettered automatically.

**Files use letters; the website editor uses numbers.** The editor labels its option boxes 1 to 5, because letters only mean something once the options are sorted. So there, writers type `\answer1` to `\answer5` (the box numbers; `\correct` is the same). Box 1 is option `A` in the file, box 2 is `B`, and so on. On save, the website converts the numbers to the letters above, and when a question is opened for editing it converts them back. Question files always contain `\answerA` to `\answerE`, never numbers.

### A reason for each option

`option_explanations` (optional, added in task 26.5) holds one short reason per option, keyed by the option's letter:

```yaml
option_explanations:
  A: Antihistamines treat skin symptoms but don't reverse airway swelling or shock.
  C: \correct is right because intramuscular adrenaline treats airway swelling and shock.
```

After answering, each reason is shown directly under its option, so it always sits next to the option it's about, whatever letter that option ends up with. When options are re-sorted, each reason moves with its option and its placeholders are rewritten too. Use `explanation` for the overall teaching point. Older questions without `option_explanations` show as before, with everything in `explanation`. On the website, each option box has its own "Why is this right or wrong?" box (using box numbers, `\answer1` to `\answer5`, like the explanation).

### Citing a reference in the text

References form a numbered list, in the order they're written in `references` (the first is 1). In `explanation` and `option_explanations`, write `\cite{1}` to point at reference 1, or `\cite{1, 3}` for several (with or without the space, as in LaTeX). On screen a citation reads "[1]" or "[1, 3]", each number a link to that reference in the numbered list (screen readers hear "Reference 1"). As in LaTeX, a note such as a page or section can go in square brackets before the number: `\cite[p. 3]{1}` reads "[1, p. 3]", and `\cite[ch. 2]{1, 3}` reads "[1, 3, ch. 2]". It works alongside the placeholders, for example `\correct is right because adrenaline treats shock \cite{1}.` A claim that still needs a source can be marked with `\cite{?}`, which reads "[citation needed]", as on Wikipedia; it needs no reference.

A citation must point at a reference that exists, and anything else that starts `\cite` (such as `\cite{a}`, or `\cite[1]` with no number in curly brackets) is reported as a typo by the validator and the website. If you remove or reorder references in a file, update the numbers yourself. On the website, removing a reference renumbers later citations, and a citation of the removed reference becomes `\cite{?}`, which must be fixed before saving. Questions without citations show as before.

### Difficulty scale

| Value | Meaning |
| --- | --- |
| 1 | Core knowledge; most final-year students should get it right. |
| 2 | Standard; expected of a well-prepared student. |
| 3 | Moderate; needs applying knowledge to a less typical presentation. |
| 4 | Hard; fine distinctions between plausible options. |
| 5 | Very hard; detail beyond what most students know at finals. |

### Notes

- Write dates as `YYYY-MM-DD`. The validator accepts them quoted or unquoted.
- Option text should be short and roughly parallel in form (all drugs, all investigations, and so on).
- The explanation should name the source of each key fact where possible, so anyone can check it.

## Running checks

One-time setup, from the repo root:

```bash
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
```

Check every question (files starting with `_` are skipped):

```bash
.venv/bin/python scripts/validate_questions.py
```

It prints `OK` and exits 0 when all questions are valid. Otherwise it lists each failing file with its errors and exits 1. On top of the JSON Schema, it checks that the filename equals `id`, ids are unique, `answer` is one of the option letters, `original_work` is `true`, empty `references` comes with the `needs-reference` tag, each reference has a title or a url, `explanation` is not empty, options are in alphabetical order, placeholders in `explanation` and `option_explanations` are valid, `option_explanations` only uses letters that are options, citations (`\cite{n}`) point at references that exist, and a question with `status: reviewed` has a `last_reviewed` date.

Run the validator's own tests:

```bash
.venv/bin/python -m pytest scripts/tests
```

## Worked example

This example is illustrative. It was written by Claude, so it keeps `status: draft-needs-clinical-review`.

```markdown
---
id: emerg-anaphylaxis-first-line-001
format_version: 1
status: draft-needs-clinical-review
stem: |
  A 24-year-old woman develops lip swelling, a widespread itchy rash and
  noisy breathing a few minutes after eating a cake at a party. She has a
  known peanut allergy. On arrival of the ambulance her respiratory rate is
  28/min, oxygen saturation 91% on air, heart rate 125 bpm and blood
  pressure 82/50 mmHg. She weighs about 60 kg.

  What is the most appropriate first drug treatment?
options:
  A: Chlorphenamine 10 mg intravenously
  B: Hydrocortisone 200 mg intravenously
  C: Adrenaline 0.5 mg (0.5 mL of 1 mg/mL) intramuscularly
  D: Adrenaline 1 mg (10 mL of 0.1 mg/mL) intravenously
  E: Salbutamol 5 mg nebulised
answer: C
explanation: |
  This is anaphylaxis: rapid onset after a likely trigger, with airway and
  breathing problems and hypotension. Intramuscular adrenaline is the first
  drug treatment, and the adult dose is 0.5 mg (0.5 mL of 1 mg/mL),
  repeated after 5 minutes if there is no improvement.

  A: Antihistamines treat skin symptoms but do not reverse airway swelling
  or shock, and are not first-line in anaphylaxis.
  B: Corticosteroids are no longer routinely advised for the emergency
  treatment of anaphylaxis and act far too slowly to help now.
  D: 1 mg intravenous adrenaline is the cardiac arrest dose. Given to a
  patient with a pulse it can cause dangerous arrhythmias and hypertension.
  Intravenous adrenaline infusions are for refractory anaphylaxis, under
  expert supervision.
  E: Nebulised salbutamol may help residual bronchospasm once adrenaline
  has been given, but does not treat airway oedema or shock.
tags:
  - emergency-medicine
  - anaphylaxis
  - prescribing
location: UK
exam: UKMLA
difficulty_estimate: 1
references:
  - title: "Emergency treatment of anaphylaxis: Guidelines for healthcare providers"
    publisher: Resuscitation Council UK
    year: 2021
author: claude-draft
original_work: true
last_reviewed: null
---

Notes for editors: distractor D tests the IM vs IV adrenaline dose error.
```
