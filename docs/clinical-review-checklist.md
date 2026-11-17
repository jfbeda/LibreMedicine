# Clinical review checklist

_Last updated: 17 November 2026._

Use this checklist for every question before its `status` changes from `draft-needs-clinical-review` to `reviewed`. A question passes only if **every** item is ticked. If any item fails, leave the status as it is and write what needs fixing (in the question's reviewer notes or the pull request).

The question format is described in [question-format.md](question-format.md).

## Before you start

- [ ] You are a qualified clinician competent in the topic of the question.
- [ ] You did not write the question yourself.

## 1. Factual accuracy

- [ ] The clinical facts in the stem are realistic and internally consistent (ages, observations, results, units, timings).
- [ ] The correct answer matches **current UK guidance** for the question's `location` and `exam` (check the guideline itself, not memory).
- [ ] Doses, thresholds and time windows quoted anywhere in the question are correct.

## 2. One clearly best answer

- [ ] The stem has enough information to reach the answer, without relying on hidden assumptions.
- [ ] Exactly one option is the single best answer. No other option is equally defensible under current guidance.
- [ ] The `answer` letter points to that option.

## 3. Distractors

- [ ] Every wrong option is plausible to a student who has not mastered the topic.
- [ ] No wrong option is absurd, and none is "correct but less complete" in a way that makes the question a trick.
- [ ] Options are roughly parallel in form and length, or there is a stated reason why not (see the reviewer notes).

## 4. Explanation

- [ ] The explanation says correctly why the answer is right.
- [ ] It says correctly why **each** wrong option is wrong.
- [ ] It contains no errors, outdated advice or unsupported statistics.

## 5. References

- [ ] Every listed reference is real, current and actually supports the answer.
- [ ] If `references` is empty and the question has the `needs-reference` tag, add a suitable reference and remove the tag, or leave the question unreviewed.

## 6. Originality

- [ ] The wording is not copied or closely paraphrased from any paid question bank, textbook or past paper that you recognise.

## 7. Difficulty

- [ ] The `difficulty_estimate` (1 to 5, see [question-format.md](question-format.md#difficulty-scale)) seems sensible. Adjust it if not.

## When it passes

1. Set `status: reviewed`.
2. Set `last_reviewed` to today's date (`YYYY-MM-DD`).
3. Run the validator: `.venv/bin/python scripts/validate_questions.py`.
4. Record your name or handle as reviewer in the pull request.
