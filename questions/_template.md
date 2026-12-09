---
# LibreMedicine question template (format version 1).
# HOW TO USE: copy this file to questions/<your-id>.md, replace every
# placeholder in <angle brackets>, and delete the comments if you like.
# Full rules: docs/question-format.md. Check your work with:
#   python scripts/validate_questions.py
# Files starting with "_" (like this one) are skipped by the validator.

# id: unique name for the question. Lowercase letters, digits and single
# hyphens, 3-80 characters. MUST equal the filename without ".md".
# Suggested pattern: <area>-<short-topic>-<nnn>, e.g. cardio-af-rate-control-001
id: <area-short-topic-001>

# format_version: version of the question format. Always 1 for now.
format_version: 1

# stem: the clinical vignette followed by the question being asked.
# Keep the "|" so you can write several lines. Indent every line 2 spaces.
stem: |
  <Age, sex and setting. Presenting complaint and history. Key examination
  findings and results, with units.>

  <What is the most appropriate / most likely ...?>

# options: 4 or 5 answer options keyed A, B, C, D and optionally E.
# Keep them short and parallel (all drugs, all diagnoses, and so on).
# List them in ALPHABETICAL order (numbers as numbers: "2 mg" before "10 mg").
# Delete the E line if you only want 4 options.
options:
  A: <option A>
  B: <option B>
  C: <option C>
  D: <option D>
  E: <option E>

# answer: the single best answer, one letter that is a key in options above.
answer: <A>

# explanation: the key teaching point: why the answer is right, and what
# students should take away. Name the source of key facts where you can, so
# anyone can check them: write \cite{1} to point at the first reference below
# (\cite{1,2} for several, \cite[p. 3]{1} to add a page), and readers see a linked [1]. Refer to options with placeholders, never bare
# letters, because letters change when options are re-sorted: \correct is the
# correct answer, \answerA to \answerE is that option. It may be left empty
# (explanation: "") if every wrong option has a reason in option_explanations.
explanation: |
  <The key point, e.g. why \correct is the best answer here.>

# option_explanations (optional): one reason per option, keyed by its letter,
# shown under that option after answering. Leave out any you don't need, or
# delete the whole block and explain everything in explanation instead.
# Placeholders work here too. (This example assumes the answer is B.)
option_explanations:
  A: <Why option A is wrong.>
  B: <Why option B is right.>
  C: <Why option C is wrong.>
  D: <Why option D is wrong.>
  E: <Why option E is wrong.>

# tags: 1 to 5 tags, lowercase-kebab-case, no duplicates, usually the
# specialty and the condition. Reuse tags already in the bank where you can
# (the site's Tags page lists them). Add the special tag needs-reference
# if references below is empty (it doesn't count towards the 5).
tags:
  - <specialty>
  - <condition>

# location: region whose guidance the question follows (2-5 capital letters).
# Currently UK.
location: UK

# exam: exam the question targets (capital letters, digits, hyphens).
# Currently UKMLA.
exam: UKMLA

# difficulty_estimate (optional): your guess, an integer from 1 to 5.
#   1 core knowledge   2 standard   3 moderate (less typical presentation)
#   4 hard (fine distinctions)   5 very hard (beyond most finalists)
# Real difficulty is measured from answers; without an estimate a question
# starts at 3. Delete this line if you'd rather not guess.
difficulty_estimate: <3>

# references: sources supporting the answer. Each needs a title or a url
# (https://...), or both; publisher and year (integer) are optional, so a
# bare link is fine. Only cite sources you are certain exist. If you have
# none yet, write "references: []" and add the needs-reference tag above.
references:
  - title: "<Guideline or source title>"
    publisher: <Issuing body, e.g. NICE>
    year: <2024>
    url: <https://...>

# author: your name or handle.
author: <your-name-or-handle>

# image (optional, usually added on the website): one picture shown below the
# stem, with its credit. Leave it out if there's no image. For someone else's
# image use source: external, their name as author, its licence (public-domain,
# CC0-1.0, CC-BY-2.0/2.5/3.0/4.0 or CC-BY-SA-2.0/2.5/3.0/4.0; never NC or ND)
# and source_url (its own page, e.g. on Wikimedia Commons). For your own image
# use source: own-work, licence: CC-BY-SA-4.0 and your name as author.
# privacy_confirmed: true means nothing in it could identify a patient, or the
# patient gave written consent for open publication.
# image:
#   url: <https://...>
#   source: external
#   author: <Creator's name>
#   licence: CC-BY-SA-4.0
#   source_url: <https://commons.wikimedia.org/wiki/File:...>
#   title: <Optional title>
#   changes: <Optional, e.g. cropped>
#   privacy_confirmed: true

# original_work: must be true. By setting it you confirm this question is
# your own original work, not copied or reworded from any question bank,
# textbook or past paper, and you release it under CC BY-SA 4.0.
original_work: true

---

<Optional notes for other editors go here, e.g. why you chose a distractor.
This part is not shown to people answering the question.>
