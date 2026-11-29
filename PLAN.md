# LibreMedicine — Plan

_Last updated: 17 November 2026 (revised the same day: the review step was replaced by community editing and voting, at the owner's request)_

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
- **Accountability:** every edit is tied to a person, which keeps the edit history meaningful and makes vandalism easy to undo.
- **Simpler build:** one kind of user from day one, instead of adding accounts later.

## Content model

Questions live as plain files in the GitHub repo; answers, ratings and flags live in a database.

- **Questions:** one Markdown/YAML file each, holding the stem, options, correct answer, explanation, tags, references and, optionally, a difficulty estimate. Every question gets a full edit history, anyone can fork the whole bank, and changes can be discussed line by line.
- **Usage data:** attempts, ratings, error reports and user accounts go in a database, because they change constantly.
- **Submissions:** a web form adds a new question straight to the bank, so contributors never need to know git. Questions written on the site are copied back into the repository so the whole bank stays forkable.

```mermaid
flowchart LR
    Write["Write<br/>Web form"] --> Live["Live<br/>In the bank at once"]
    Live --> Answer["Answer and rate<br/>Scores update"]
    Answer -- spot a mistake --> Edit["Edit<br/>Anyone signed in; full history"]
    Edit --> Live
    Answer -- low ratings or error reports --> Sink["Sinks<br/>Shown less, then hidden"]
```

There is no review step. A question is live as soon as it's written; the community improves it by editing, and poor questions sink as they're downvoted or reported.

## Difficulty

Difficulty is measured from answers, not voted on. Once a question has a few hundred attempts, the share of people who get it right is the most reliable signal.

- **Rating method:** an Elo-style or item response theory (IRT) model rates questions and users against each other. A question that strong users get wrong rises in difficulty; one everyone gets right falls.
- **Starting point:** a new question begins at medium (3 of 5). Older questions that carry an author's estimate begin at that estimate instead; writers are no longer asked for one.
- **Early prompts:** while a question has few attempts, users are occasionally asked "how hard was this?" to refine the estimate. The prompts stop once answer data takes over.
- **Use:** difficulty lets users filter questions and will later power adaptive practice.

## Quality

Questions are ranked by how confident we can be that they're good, not by their average rating. One 5★ rating shouldn't outrank forty ratings averaging 4.6★.

- **Rating prompt:** after answering, users are sometimes asked to rate the question (clear? fair? useful explanation?).
- **Ranking:** a Wilson lower-bound score combines the average with the number of ratings, so well-tested questions rise and thinly rated ones wait.
- **Error reports:** a "report an error" button on every question asks for a reason and, ideally, a source. Reports act as flags: admins see them, and reports from several people pull a question out of rotation until it's fixed.
- **Retirement:** questions that stay low-rated after many ratings are flagged for rewrite or removal.

## Medical accuracy

Accuracy is the hardest problem and the main thing paid banks charge for. Without a review step, it rests on openness, citations and the community:

- **Citations:** every answer should cite a guideline or source (e.g. NICE, CKS, BNF, a royal college guideline), so anyone can check it. Questions without one are tagged `needs-reference`.
- **Anyone can fix a mistake:** signed-in users can edit any question, and every edit is kept in a public history that admins can revert.
- **Error reports:** a "report an error" button flags a question; reports from several people take it out of rotation until it's fixed.
- **Voting:** ratings move good questions up and poor ones down, until very low-rated questions are hidden.
- **Region tags:** guidelines differ between countries (NICE vs US guidance, for example), so each question can be tagged with the region it applies to. The first target is the UKMLA.
- **Honest labelling:** the site says questions are community-written and may contain errors. It's a study aid, not clinical advice.

## Licensing and originality

Questions are licensed CC BY-SA 4.0 and the code AGPL-3.0-or-later (decided by the owner on 28 Nov 2026).

- **CC BY-SA for questions:** contributors keep credit, and anyone who copies or adapts the bank must keep it open under the same licence.
- **AGPL for code:** anyone running a modified copy as a website must share their changes, so a closed, hosted fork of the platform isn't possible. This matches the share-alike questions.
- **Original work only:** submissions must be the contributor's own. Questions copied or reworded from PassMedicine, Quesmed or textbooks are a copyright problem and could get the project taken down.
- **Contributor agreement:** each submission includes a short confirmation that it is original and released under CC BY-SA.

## MVP scope and tech stack

The first release is the smallest version that proves the loop: write, answer, rate, improve.

1. A question file format, with 10–20 seed questions.
2. Login, required for everything beyond the landing page.
3. A web app to browse by topic, answer questions, see the explanation and rate the question.
4. An attempts table plus the difficulty and quality scoring above.
5. A submission form, community editing and moderation of error reports.

Proposed stack, open to change:

| Part | Choice | Why |
| --- | --- | --- |
| Web app | Next.js (TypeScript) | Widely used, well documented, free hosting on Vercel |
| Database and login | Supabase (Postgres + Auth) | Free tier covers early use; email and Google login built in |
| Question content | Markdown/YAML files in this repo | Versioned, forkable |
| Hosting | Vercel + Supabase free tiers | No cost at this scale |

## Open questions

- Decided: the UKMLA is the first exam, with location tags to widen later. Decided 28 Nov 2026: UKMLA only for now; choose the next exam once UKMLA topics are well covered, following where contributors are.
- Decided 28 Nov 2026: the code licence is AGPL-3.0.
- Decided 28 Nov 2026: email and password login only for now; Google can be switched on later, and university accounts only with a partner university.
- Decided: there is no review step; questions go straight into the bank and the community edits and votes on them.
