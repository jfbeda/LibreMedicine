# Wireframes

> **Updated 17 November 2026:** the review step has been removed at the owner's request. Questions go straight into the bank, anyone signed in can edit them, and poor questions sink through ratings and error reports (see [PLAN.md](../../PLAN.md)). Sections below that describe reviewers, review labels or a review queue are kept as a record of the earlier design and no longer apply; the review queue is replaced by an admin Moderation page for error reports.

_Last updated: 17 November 2026._

Plain-text wireframes for each screen in [screens.md](screens.md). Each is drawn at **mobile width first** (about 360 px), with a note on how it changes on desktop. Labels in `[brackets]` are buttons or links; `( )` and `(•)` are radio options; `[ ]` and `[x]` are checkboxes. Visual style, colour and accessibility rules are in [design-notes.md](design-notes.md).

All signed-in screens share a header and footer:

```text
+----------------------------------+
| LibreMedicine          [≡ Menu]  |   Menu: Topics, Submit, Review*,
+----------------------------------+         Settings, Sign out
|                                  |   * reviewers only
|          (page content)          |
|                                  |
+----------------------------------+
| Manifesto · Licences · Report a  |
| problem · Study aid, not advice  |
+----------------------------------+
```

Desktop: the menu becomes a row of links in the header, and content sits in a centred column (max about 720 px for reading screens).

## 1. Landing (`/`)

```text
+----------------------------------+
| LibreMedicine          [Log in]  |
+----------------------------------+
|                                  |
|  Free, open medical exam         |
|  questions, written and checked  |
|  by the people who use them.     |
|                                  |
|  [   Log in or sign up   ]       |
|  Read the manifesto ->           |
|                                  |
|  How it works                    |
|  1 Submit  Anyone can write a    |
|            question.             |
|  2 Review  Clinicians check it   |
|            before it is marked   |
|            reviewed.             |
|  3 Answer  Practise by topic     |
|            with explanations.    |
|  4 Rate    Your answers and      |
|            ratings rank the      |
|            best questions.       |
|                                  |
|  Early project: questions are    |
|  still being reviewed.           |
+----------------------------------+
| Manifesto · Licences             |
+----------------------------------+
```

Desktop: pitch and button on the left, the four steps in a row of four cards below or to the right.

## 2. Login (`/login`)

```text
+----------------------------------+
| LibreMedicine                    |
+----------------------------------+
|  Log in        |  Sign up        |   <- two tabs
|  ==========                      |
|                                  |
|  Email                           |
|  [______________________]        |
|  Password                        |
|  [______________________]        |
|                                  |
|  ! Wrong email or password.      |   <- error, shown in text
|                                  |      with an icon, not colour only
|  [        Log in         ]       |
|  Forgot password?                |
|                                  |
|  ------------ or ------------    |
|  [  Continue with Google  ]      |
|                                  |
|  Accounts are free. We ask you   |
|  to log in so scores can't be    |
|  skewed by spam. Why? ->         |
+----------------------------------+
```

Desktop: the same form in a centred card about 400 px wide.

## 3. Topic browser (`/topics`, `/topics/[tag]`)

`/topics`:

```text
+----------------------------------+
| LibreMedicine          [≡ Menu]  |
+----------------------------------+
|  Topics                          |
|  [ Search topics...         ]    |
|                                  |
|  +----------------------------+  |
|  | Cardiovascular        12 > |  |
|  | 7 answered · 5 correct     |  |
|  +----------------------------+  |
|  | Respiratory            9 > |  |
|  | Not started                |  |
|  +----------------------------+  |
|  | Paediatrics            6 > |  |
|  +----------------------------+  |
|  ...                             |
+----------------------------------+
```

`/topics/[tag]`:

```text
+----------------------------------+
| < Topics                         |
|  Respiratory · 9 questions       |
|                                  |
|  Difficulty [All v]  Show [All v]|
|                                  |
|  [   Start 10 questions   ]      |
|                                  |
|  +----------------------------+  |
|  | ✓ Reviewed    Difficulty 2 |  |
|  | 70-year-old with COPD and  |  |
|  | low oxygen saturation...   |  |
|  | You: correct ✓             |  |
|  +----------------------------+  |
|  | Not reviewed  Difficulty 3 |  |
|  | 41-year-old with pleuritic |  |
|  | chest pain after surgery...|  |
|  | Not answered               |  |
|  +----------------------------+  |
+----------------------------------+
```

Desktop: `/topics` becomes a grid of topic cards (3 to 4 per row). On `/topics/[tag]` the filters move to a left sidebar and the question list fills the rest.

## 4. Question and explanation (`/questions/[id]`)

Before answering:

```text
+----------------------------------+
| < Respiratory          3 of 10   |
|                                  |
|  [Not reviewed]                  |   <- small tag, always visible
|                                  |
|  A 70-year-old man with severe   |
|  COPD is brought to the          |
|  emergency department with ...   |
|                                  |
|  What is the most appropriate    |
|  initial oxygen therapy?         |
|                                  |
|  ( ) A  Reservoir mask 15 L/min  |
|  (•) B  Venturi mask 24 or 28%   |
|  ( ) C  No oxygen until ABG      |
|  ( ) D  Nasal cannulae 4 L/min   |
|  ( ) E  Start NIV immediately    |
|                                  |
|  [     Submit answer      ]      |
+----------------------------------+
```

After answering:

```text
+----------------------------------+
| < Respiratory          3 of 10   |
|  [Not reviewed]                  |
|                                  |
|  ✓ Correct. You chose B.         |   <- word + icon, not colour only
|                                  |
|     A  Reservoir mask  ✗         |
|  >  B  Venturi mask    ✓ Answer  |
|     C  No oxygen       ✗         |
|     D  Nasal cannulae  ✗         |
|     E  Start NIV       ✗         |
|                                  |
|  Explanation                     |
|  He is at risk of hypercapnic    |
|  respiratory failure ...         |
|  A: ...  C: ...  D: ...  E: ...  |
|                                  |
|  References                      |
|  · BTS guideline for oxygen use  |
|    ... (British Thoracic Society)|
|                                  |
|  Location UK · Exam UKMLA        |
|  Last reviewed: never            |
|                                  |
|  (rating prompt, sometimes: §5)  |
|                                  |
|  [ Report an error ]             |
|  [     Next question  ->  ]      |
+----------------------------------+
```

Desktop: the stem and options in a reading column. After answering, the explanation and references can sit in a right-hand panel beside the options on wide screens (over about 1100 px), so both are visible together.

## 5. Rating prompt (panel on the question page)

```text
+----------------------------------+
|  Help rank this question         |
|  (optional)                      |
|                                  |
|  Was it clear and fair?          |
|  [1] [2] [3] [4] [5]             |
|                                  |
|  Was the explanation useful?     |
|  [1] [2] [3] [4] [5]             |
|                                  |
|  How hard was it?                |   <- only while few attempts
|  [Very easy]... [Very hard]      |
|                                  |
|  [ Send ]        [ Skip ]        |
+----------------------------------+
```

After sending, the panel collapses to "Thanks, rating saved." Desktop: same panel, inline under the explanation, never a blocking pop-up.

## 6. Submission form (`/submit`)

```text
+----------------------------------+
| LibreMedicine          [≡ Menu]  |
+----------------------------------+
|  Submit a question               |
|  Your own original work only.    |
|  How to write a good one ->      |
|                                  |
|  Vignette and question *         |
|  [                          ]    |
|  [                          ]    |
|                                  |
|  Options *       Correct?        |
|  A [_______________]  ( )        |
|  B [_______________]  ( )        |
|  C [_______________]  ( )        |
|  D [_______________]  ( )        |
|  E [_______________]  ( )        |
|  (E optional)                    |
|                                  |
|  Explanation *                   |
|  Why the answer is right, and    |
|  why each other option is wrong. |
|  [                          ]    |
|                                  |
|  Topic tags *  [cardio x][+ add] |
|  Location [UK v]  Exam [UKMLA v] |
|  Difficulty estimate (1-5) [3 v] |
|                                  |
|  References                      |
|  Title [___________]             |
|  Publisher [_______]  [+ add]    |
|  [ ] I have no reference yet     |
|      (adds needs-reference)      |
|                                  |
|  [ ] This question is my own     |
|      original work, not copied   |
|      or reworded from any bank,  |
|      textbook or past paper. I   |
|      release it under CC BY-SA   |
|      4.0. *                      |
|                                  |
|  [ Preview ]   [   Submit   ]    |
+----------------------------------+
```

Errors appear in text next to each field and in a summary at the top. Desktop: the form stays in one column (easier to scan), with a live preview of the question in a right-hand column.

## 7. Review queue (`/review`, `/review/[id]`)

`/review`:

```text
+----------------------------------+
| LibreMedicine          [≡ Menu]  |
+----------------------------------+
|  Review queue · 7 waiting        |
|  Reason [All v]  Topic [All v]   |
|                                  |
|  +----------------------------+  |
|  | NEW SUBMISSION             |  |
|  | renal-aki-fluids-002       |  |
|  | by alice · 2 days ago      |  |
|  +----------------------------+  |
|  | ERROR REPORT (2)           |  |
|  | resp-pe-investigation-001  |  |
|  | "Wells threshold wrong?"   |  |
|  +----------------------------+  |
|  | REVIEW OUT OF DATE         |  |
|  | cardio-af-anticoag-001     |  |
|  | last reviewed 2025-03-02   |  |
|  +----------------------------+  |
+----------------------------------+
```

`/review/[id]`:

```text
+----------------------------------+
| < Queue                          |
|  resp-pe-investigation-001       |
|  In queue: ERROR REPORT (2)      |
|                                  |
|  Reports                         |
|  · "Wells cut-off is >4, check"  |
|    source: NICE VTE guideline    |
|                                  |
|  (question shown as students     |
|   see it, with answer and        |
|   explanation)                   |
|                                  |
|  Checklist                       |
|  [ ] Facts match UK guidance     |
|  [ ] One best answer             |
|  [ ] Plausible distractors       |
|  [ ] Explanation correct         |
|  [ ] References real             |
|  [ ] Original wording            |
|  [ ] Difficulty sensible         |
|                                  |
|  Comment [__________________]    |
|                                  |
|  [ Approve ] [Request changes]   |
|  [ Withdraw from rotation ]      |
+----------------------------------+
```

**Approve** is disabled until every checklist box is ticked, and for the question's own author. Desktop: the queue list stays in a left column and the selected item opens on the right, so a reviewer can move through items without going back.
