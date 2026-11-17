# Design notes

> **Updated 17 November 2026:** the review step has been removed at the owner's request. Questions go straight into the bank, anyone signed in can edit them, and poor questions sink through ratings and error reports (see [PLAN.md](../../PLAN.md)). Sections below that describe reviewers, review labels or a review queue are kept as a record of the earlier design and no longer apply; the review queue is replaced by an admin Moderation page for error reports.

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

## 3. Being honest about accuracy

There is no review step (PLAN.md, "Medical accuracy"), so the site never implies a question has been checked.

Rules:

1. **No review labels.** Questions show no "Reviewed" or "Not reviewed" tag.
2. **Every page footer says:** "A study aid, not clinical advice."
3. **Questions out of rotation** (open error reports from several people) are left out of practice; a direct link shows "This question is being checked" instead of the question.
4. **References are always shown** after answering, or "No reference yet", so readers can check the source.
5. **Mistakes are easy to act on:** "Report an error" sits on every question, and (from task 16.3) an edit link.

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
| Review checklist | `/review/[id]` | Mirrors [question-quality-checklist.md](../question-quality-checklist.md); Approve disabled until complete. |
| Empty state | Lists | Friendly message and next action (for example "No questions in this topic yet."). |
