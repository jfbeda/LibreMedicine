# LibreMedicine — Plan

_Last updated: 17 November 2026_

## Overview

LibreMedicine is a free, open question bank for medical students, written by its users. It aims to match what paid banks such as PassMedicine and Quesmed offer — a large set of good questions across every topic — without a subscription.

- Anyone can submit a question, tagged with topic and expected difficulty.
- Users answer questions and are occasionally asked how hard and how good each one was.
- Answer data and ratings surface a high-quality set of questions on every topic.
- Content and code are openly licensed, so the bank can never be locked away.

## Accounts

Everyone logs in before answering a question, from the first release. Accounts stay free.

- **Better data:** every attempt is tied to a person, so difficulty and quality scores can't be skewed by anonymous spam or repeat voting.
- **Personal progress:** users can see their history, weak topics and questions to revisit.
- **Trust levels:** contributors and reviewers earn permissions over time, which the review queue depends on.
- **Simpler build:** one kind of user from day one, instead of adding accounts later.

## Content model

Questions live as plain files in the GitHub repo; answers, ratings and flags live in a database.

- **Questions:** one Markdown/YAML file each, holding the stem, options, correct answer, explanation, tags, difficulty estimate and references. Every question gets a full edit history, anyone can fork the whole bank, and reviewers can comment line by line.
- **Usage data:** attempts, ratings, error reports and user accounts go in a database, because they change constantly.
- **Submissions:** a web form turns a new question into a pull request, so contributors never need to know git.

```mermaid
flowchart LR
    Submit["Submit<br/>Web form opens a PR"] --> Review["Review<br/>Trusted user approves"]
    Review --> Live["Live<br/>Shown as reviewed"]
    Live --> Answer["Answer and rate<br/>Scores update"]
    Review -- changes requested --> Submit
    Answer -- error report or stale review date --> Review
```

A question only reaches users after review, and an error report or an out-of-date review sends it back to the queue.

## Difficulty

Difficulty is measured from answers, not voted on. Once a question has a few hundred attempts, the share of people who get it right is the most reliable signal.

- **Rating method:** an Elo-style or item response theory (IRT) model rates questions and users against each other. A question that strong users get wrong rises in difficulty; one everyone gets right falls.
- **Starting point:** a new question begins at the author's estimate.
- **Early prompts:** while a question has few attempts, users are occasionally asked "how hard was this?" to refine the estimate. The prompts stop once answer data takes over.
- **Use:** difficulty lets users filter questions and will later power adaptive practice.

## Quality

Questions are ranked by how confident we can be that they're good, not by their average rating. One 5★ rating shouldn't outrank forty ratings averaging 4.6★.

- **Rating prompt:** after answering, users are sometimes asked to rate the question (clear? fair? useful explanation?).
- **Ranking:** a Wilson lower-bound score combines the average with the number of ratings, so well-tested questions rise and thinly rated ones wait.
- **Error reports:** a "report an error" button on every question asks for a reason and, ideally, a source. Reports go to the review queue and can pull a question out of rotation.
- **Retirement:** questions that stay low-rated after many ratings are flagged for rewrite or removal.

## Medical accuracy and review

Accuracy is the hardest problem and the main thing paid banks charge for. Every safeguard below is part of the first release.

- **Citations required:** every answer cites a guideline or source (e.g. NICE, CKS, BNF, a royal college guideline).
- **Review queue:** new questions show as "unreviewed" until a trusted reviewer approves them. Users can choose whether to see unreviewed questions.
- **Last-reviewed date:** each question records when it was last checked. Questions past a set age resurface for checking, because guidelines change.
- **Region tags:** guidelines differ between countries (NICE vs US guidance, for example), so each question is tagged with the region it applies to. The first target is the UKMLA. Every question still carries a location tag (e.g. UK, US, Australia), so the bank can widen to exams around the world without changing its format.
- **Trust levels:** reviewer status is earned through accepted submissions and accurate error reports, and can later be tied to verified clinicians.

## Licensing and originality

Questions are licensed CC BY-SA 4.0 and the code MIT or AGPL, to be decided.

- **CC BY-SA for questions:** contributors keep credit, and anyone who copies or adapts the bank must keep it open under the same licence.
- **Code licence:** MIT is the simplest. AGPL also forces anyone running a modified copy as a website to share their changes.
- **Original work only:** submissions must be the contributor's own. Questions copied or reworded from PassMedicine, Quesmed or textbooks are a copyright problem and could get the project taken down.
- **Contributor agreement:** each submission includes a short confirmation that it is original and released under CC BY-SA.

## MVP scope and tech stack

The first release is the smallest version that proves the loop: submit, review, answer, rate.

1. A question file format, with 10–20 seed questions.
2. Login, required for everything beyond the landing page.
3. A web app to browse by topic, answer questions, see the explanation and rate the question.
4. An attempts table plus the difficulty and quality scoring above.
5. A submission form and a review queue.

Proposed stack, open to change:

| Part | Choice | Why |
| --- | --- | --- |
| Web app | Next.js (TypeScript) | Widely used, well documented, free hosting on Vercel |
| Database and login | Supabase (Postgres + Auth) | Free tier covers early use; email and Google login built in |
| Question content | Markdown/YAML files in this repo | Versioned, reviewable, forkable |
| Hosting | Vercel + Supabase free tiers | No cost at this scale |

## Open questions

- Decided: the UKMLA is the first exam, with location tags to widen later. Which exam or country comes next?
- Code licence: MIT or AGPL?
- Which login methods: email only, or Google and university accounts too?
- How does someone first become a reviewer, before there are trusted users?
- Should unreviewed questions be visible to everyone, or only to people who opt in?
