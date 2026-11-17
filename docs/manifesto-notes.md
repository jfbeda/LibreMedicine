# Manifesto: notes before the beta

_Written 17 November 2026 for the owner. Your draft (`web/content/manifesto.md`) hasn't been changed. Everything below is a suggestion; take what's useful._

`/manifesto` is a public page, so anything on it is the first thing testers read. Here's what needs attention, most important first.

## Must fix

### 1. Unfinished sentence (line 23)

> Other question banks offer

It shows on the page as it is. Either finish it or delete it.

### 2. Heading and closing line still rely on review

There's no review step now, but the draft says:

- Heading: "Accuracy comes from review and citations"
- Last line: "Its accuracy will only ever be as good as its review"

**Suggested heading:** `## Accuracy comes from citations and the community`

**Suggested closing paragraph:**

> LibreMedicine is at an early stage. The bank is small, and its accuracy depends on the people who use it: every question you check, fix, rate or report makes the next person's question better. Its accuracy will only ever be as good as its community's care, and its size only as large as its community.

### 3. The claim about other question banks (line 21)

> Most question banks claim to deliver accurate questions by having dubious review processes by clinicians or simply failing to address the question.

This is a claim about other companies that a reader could ask you to back up, and "dubious" invites an argument you don't need. The page is stronger if it explains what LibreMedicine does rather than what others do badly.

**Suggested replacement for the whole paragraph:**

> Medical accuracy is the hardest part of any question bank. At LibreMedicine, every question should cite its sources, such as national guidelines or a formulary, so anyone can check it. When something's wrong, anyone can fix it, and every change is kept in the question's history. Questions that people rate poorly sink and then disappear from practice, and a "Report an error" button flags a question for others to fix.

## Small fixes

| Line | Now | Suggested |
| --- | --- | --- |
| 3 | `--- a place that I pay to be ---` | `— a place I pay to be —` (Markdown shows `---` as three hyphens, not a dash) |
| 17 | "Each question lives as a plain text file with a full edit history." | "Every question has a full edit history, and the whole bank is kept as plain text files anyone can download." |
| 21 | "every question can must cite its sources" | "every question should cite its sources" |
| 21 | "check its accuracies" | "check it" |
| 21 | "bring them back inline with" | "bring them back in line with" |
| 27 | "the first questions are mostly drafts" | "the first questions were written to get the bank started" |

## Worth a second look

- **"costs nothing to use, and never will"** (line 9) is a promise. It fits the licence and the project's aims; just make sure you're happy to stand by it.
- **"The code for this website is open too"** (line 11) is only true if the GitHub repository is public. If it's private for now, say "will be open" or make it public before the beta.
- **Your name** is in the first paragraph. That's your choice to make. Mention it only if you're comfortable with it appearing on a public page.
- The page doesn't yet mention **editing, ratings or "Report an error"**: the suggested accuracy paragraph above covers all three in a few lines.
