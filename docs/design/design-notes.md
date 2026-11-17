# Design notes

_Last updated: 17 November 2026._

Principles for the LibreMedicine web app. They apply to every screen in [screens.md](screens.md) and [wireframes.md](wireframes.md).

## 1. Mobile first

Most students will practise on their phones, in short gaps.

- Design every screen at about 360 px wide first, then widen. Never require horizontal scrolling.
- Tap targets at least 44 × 44 px, with space between answer options so a mis-tap is unlikely.
- One main action per screen, placed where a thumb can reach it (for example **Submit answer**, **Next question**).
- Keep pages light: question pages are mostly text and should load fast on a weak mobile connection.
- Body text at least 16 px, line length about 60 to 75 characters on wide screens.

## 2. Accessibility

Target: **WCAG 2.2 level AA**.

### Contrast

- Normal text: contrast ratio at least **4.5:1** against its background.
- Large text (about 24 px, or 19 px bold) and essential icons, focus rings and input borders: at least **3:1**.
- Check both light and dark themes, and the right/wrong highlight colours, with a contrast checker before release.

### Keyboard use

- Every action works with the keyboard alone: Tab and Shift+Tab move between controls in a logical order; Enter or Space activates; arrow keys move between answer options (a native radio group).
- A clearly visible focus ring on every focusable element. Never remove outlines without a replacement.
- A "Skip to content" link at the top of each page.
- The rating prompt and any dialog never trap focus, and Escape closes them.
- After submitting an answer, move focus to the result ("Correct. You chose B.") so keyboard and screen-reader users hear it at once.

### Never use colour alone for right and wrong

Green and red are hard to tell apart for many people with colour vision deficiency. Every right/wrong signal uses **colour plus a word plus an icon**:

| State | Text | Icon | Colour (supporting only) |
| --- | --- | --- | --- |
| Your answer was right | "Correct" | ✓ | green tint |
| Your answer was wrong | "Incorrect" | ✗ | red tint |
| The correct option | "Answer" | ✓ | green border |
| An option you chose wrongly | "Your answer" | ✗ | red border |

The same rule applies to form errors (text message and icon next to the field, plus a summary at the top) and to review labels (below).

### Other

- Semantic HTML first: real `<button>`, `<label>`, `<fieldset>` and `<legend>` for answer options, headings in order.
- Every form field has a visible label. Placeholder text is not a label.
- Respect "reduce motion" settings. No information is shown only by animation.
- Text can be zoomed to 200% without loss of content.
- Plain English throughout. Spell out abbreviations the first time on a page where practical.

## 3. Showing "unreviewed" and "reviewed"

Medical accuracy depends on review (PLAN.md, "Medical accuracy and review"), so a user must **always** know whether the question in front of them has been checked.

Rules:

1. **Every question shows a review label**, on the topic list, on the question before answering, and on the explanation after answering. The label is never hidden, collapsed or placed below the fold.
2. **The label uses text and an icon, not colour alone.**

   | Status (`status` field) | Label text | Icon | Supporting text |
   | --- | --- | --- | --- |
   | `reviewed` | **Reviewed** | ✓ (shield or tick) | "Checked by a clinician on 12 March 2027." (from `last_reviewed`) |
   | `draft-needs-clinical-review` | **Unreviewed draft** | ⚠ (warning) | "Not yet checked by a clinician. It may contain errors." |

3. **Unreviewed questions are hidden by default.** Users must opt in through a clearly worded setting, with a one-line warning, to see them (provisional decision D4 in [DECISIONS.md](../../DECISIONS.md)).
4. **Unreviewed questions look different at a glance**: a full-width warning band at the top of the question card, not only a small badge.
5. **Reviewed but due for re-check:** when `last_reviewed` is older than the set age, add "Review due" to the supporting text. It stays shown as Reviewed until a reviewer decides otherwise.
6. **Withdrawn questions** (pulled after an error report) are not shown to users at all; a direct link shows "This question is being corrected."
7. Every question page footer says: "Study aid, not clinical advice."

## 4. Component list

A short set of reusable components keeps screens consistent.

| Component | Used on | Notes |
| --- | --- | --- |
| Site header and menu | All signed-in screens | Collapses to a menu button on mobile. |
| Footer | All screens | Manifesto, licences, report a problem, "study aid, not advice". |
| Button (primary, secondary, link) | All | One primary per screen. Visible focus ring. |
| Review status label | Topic list, question, review queue | Section 3 rules. Text plus icon. |
| Topic card | `/topics` | Name, count, user progress. |
| Question list item | `/topics/[tag]` | Review label, difficulty, first line of stem, user result. |
| Question stem | Question page, preview | Readable text block; supports simple tables of results. |
| Answer option group | Question page | Native radio group in a `<fieldset>`; shows right/wrong state after answering. |
| Result banner | Question page | "Correct" or "Incorrect" with icon; receives focus. |
| Explanation panel | Question page | Explanation, references list, location, exam, last reviewed date. |
| Rating prompt | Question page | Optional, skippable, inline. Never blocks. |
| Report error dialog | Question page | Reason (required) and source (optional). |
| Form field | Login, submit, review | Label, help text, error message with icon. |
| Error summary | Login, submit | List of errors at the top, each linking to its field. |
| Filter bar | Topics, review queue | Dropdowns and toggles; becomes a sidebar on desktop. |
| Review checklist | `/review/[id]` | Mirrors [clinical-review-checklist.md](../clinical-review-checklist.md); Approve disabled until complete. |
| Empty state | Lists | Friendly message and next action (for example "No reviewed questions in this topic yet. Show unreviewed?"). |
