# Screens and routes

> **Updated 17 November 2026:** the review step has been removed at the owner's request. Questions go straight into the bank, anyone signed in can edit them, and poor questions sink through ratings and error reports (see [PLAN.md](../../PLAN.md)). Sections below that describe reviewers, review labels or a review queue are kept as a record of the earlier design and no longer apply; the review queue is replaced by an admin Moderation page for error reports.

_Last updated: 17 November 2026. Covers the first release (MVP) described in [PLAN.md](../../PLAN.md)._

## Roles

Each role can see everything the roles above it can see.

| Role | Who |
| --- | --- |
| Logged out | Any visitor without an account or not signed in. |
| User | Anyone signed in. Default role for new accounts. |
| Contributor | A user who has had at least one question accepted. Earns a public contributor credit. |
| Reviewer | A trusted user who can approve questions. At first, an allowlist of maintainers set by the owner (see [DECISIONS.md](../../DECISIONS.md), D5). |

An `admin` role also exists in the database for managing roles. It has no screen of its own in the MVP.

## Summary

| # | Screen | Route | Who can see it |
| --- | --- | --- | --- |
| 1 | Landing | `/` | Everyone, including logged out |
| 2 | Login | `/login` (plus `/auth/callback`) | Everyone; signed-in users are sent to `/topics` |
| 3 | Topic browser | `/topics` and `/topics/[tag]` | User and above |
| 4 | Question and explanation | `/questions/[id]` | User and above |
| 5 | Rating prompt | Part of `/questions/[id]` after answering (no route of its own) | User and above |
| 6 | Submission form | `/submit` | User and above |
| 7 | ~~Review queue~~ Moderation (error reports, out-of-rotation and low-rated questions) | `/moderation` | Admin only |

`/manifesto` is also public (see Phase 6 in [TODO.md](../../TODO.md)). Every other route redirects logged-out visitors to `/login`, then back to the page they asked for after signing in.

## 1. Landing

- **Route:** `/`
- **Who:** everyone.
- **Data:** none from the database. Static text. Optionally, the number of reviewed questions (a single count), shown only once there are some.
- **Main actions:**
  - Read a short pitch and the submit, review, answer, rate loop.
  - **Log in or sign up** (goes to `/login`).
  - Read the manifesto (`/manifesto`).
  - If already signed in: **Start practising** (goes to `/topics`).

## 2. Login

- **Routes:** `/login`; `/auth/callback` handles the return from Google and email confirmation links and has no visible content.
- **Who:** everyone. Signed-in users are redirected to `/topics`.
- **Data:** the auth session; an optional `next` parameter saying where to go after sign-in.
- **Main actions:**
  - Sign in with email and password.
  - Sign up with email and password (then confirm by email).
  - **Continue with Google.**
  - See clear error messages (wrong password, email not confirmed, account exists).
  - A short note that accounts are free and why login is required (see PLAN.md, "Accounts").

## 3. Topic browser

- **Routes:** `/topics` lists topics; `/topics/[tag]` lists the questions in one topic.
- **Who:** user and above.
- **Data:**
  - Topic tags with a count of questions in each (built from the question files).
  - For `/topics/[tag]`: each question's id, short title or first line of stem, review status, difficulty, and whether this user has answered it and got it right.
  - (Unreviewed questions are shown to everyone with a "Not reviewed" tag; owner's decision of 17 Nov 2026 replaced D4.)
- **Main actions:**
  - Choose a topic.
  - Filter by difficulty and by answered or unanswered.
  - **Start** a run of questions in the topic, or open one question.

## 4. Question and explanation

- **Route:** `/questions/[id]`
- **Who:** user and above. All questions, reviewed or not.
- **Data:**
  - From the question file: stem, options, answer, explanation, references, tags, location, exam, status, last reviewed date.
  - From the database: this user's previous attempts on the question; the question's measured difficulty and number of attempts (once there are enough).
- **Main actions:**
  - **Before answering:** read the stem, choose one option, **Submit answer**.
  - **After answering:** see whether the answer was right; see the correct option and the explanation for every option; see the references; see the review label and last reviewed date.
  - **Report an error** (reason and, ideally, a source).
  - **Next question** in the same topic, or back to the topic.
  - The review status label ("Reviewed" or "Not reviewed") is shown before and after answering (see [design-notes.md](design-notes.md)).

## 5. Rating prompt

- **Route:** none. A panel shown on the question page after the explanation, only sometimes (not after every question) so users are not nagged.
- **Who:** user and above, after answering.
- **Data:** writes one rating row (question id, user, scores) to the database. Reads whether this user has already rated the question, so they are not asked twice.
- **Main actions:**
  - Rate quality: clear, fair, useful explanation (simple scale).
  - While the question has few attempts: "How hard was this?" (1 to 5).
  - **Skip** at any time. Skipping never blocks moving on.

## 6. Submission form

- **Route:** `/submit`
- **Who:** user and above. Anyone signed in can submit (see PLAN.md, "Overview").
- **Data:** the form fields map one-to-one to the question format in [question-format.md](../question-format.md). On submit, the server validates the question with the same rules as the validator and opens a pull request through the GitHub API (planned).
- **Main actions:**
  - Fill in stem, 4 or 5 options, correct answer, explanation for each option, tags, location, exam, difficulty estimate and references (or mark "needs reference").
  - Tick the **contributor confirmation** (original work, released under CC BY-SA 4.0). Submission is impossible without it.
  - **Preview** the question as a student would see it.
  - **Submit** and receive a link to track the submission.
  - Save a draft locally and come back later.

## 7. Review queue

- **Routes:** `/review` lists questions waiting for review; `/review/[id]` shows one item.
- **Who:** reviewer only. Other users get a "not authorised" page.
- **Data:**
  - New submissions (open pull requests), questions with error reports, and reviewed questions whose last review date is too old.
  - For each item: the question, why it is in the queue (new, error report, stale review), the error report text and source if any, and the author.
- **Main actions:**
  - Filter by reason and topic.
  - Open an item and work through the [clinical review checklist](../question-quality-checklist.md).
  - **Approve** (sets `status: reviewed` and `last_reviewed`), **Request changes** with a comment, or **Withdraw** a live question from rotation while an error is fixed.
  - Reviewers cannot approve their own questions.
