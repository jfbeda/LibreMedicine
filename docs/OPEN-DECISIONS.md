# Open decisions for the owner

_Last updated: 17 November 2026._

These are choices only the project owner can make. Each has the options, what changes, and a recommendation. Nothing here blocks building; the current setting is in place until you decide. When you decide, update `DECISIONS.md` (and `PLAN.md` for the open questions there).

## 1. Code licence: MIT or AGPL? (D1, PLAN.md)

**Current:** MIT, marked provisional (`LICENSE`).

| Option | What it means |
| --- | --- |
| **MIT** | Anyone can use, change and run the code, including in closed products, without sharing changes. Simplest; widest reuse. |
| **AGPL-3.0** | Anyone who runs a modified copy as a website must publish their changes under the same licence. Stops a closed, hosted fork of the platform. |

**Recommendation: AGPL-3.0**, decided soon. The manifesto promises "no lock-in, by design", and the questions are already share-alike (CC BY-SA). AGPL extends the same idea to the software, so nobody can take the platform closed. Changing licence later needs every code contributor's agreement, which is easiest now, while there are none from outside. If you'd rather maximise reuse (for example by universities embedding parts in their own tools), MIT is the reasonable alternative.

## 2. Question licence: CC BY-SA 4.0 (D2)

**Current:** CC BY-SA 4.0 (`questions/LICENSE.md`), as stated in PLAN.md.

**Recommendation: confirm it.** It's written into every contributor confirmation already. Changing it later would need every author's agreement.

## 3. Login methods (D3, PLAN.md)

**Current:** email and password, plus Google (Google still needs setting up: `docs/SETUP-supabase.md`, step 4).

| Option | Notes |
| --- | --- |
| Email only | Simplest; no Google Cloud setup. |
| Email + Google (current) | Most students already have a Google account. |
| + University single sign-on | Needs setting up with each university separately; worth it only with a partner institution. |

**Recommendation: keep email + Google**, finish the Google setup, and add university sign-on only if a university asks to partner.

## 4. Unreviewed questions (D4, PLAN.md)

**Decided by you on 17 November 2026:** unreviewed questions are shown to everyone with a small "Not reviewed" tag, with no other warning (task 9.1). Nothing to decide, but note that the project rules still say no question is **publishable** until a clinician has reviewed it, so a public launch waits for the clinical review in `BLOCKERS.md`.

## 5. How the first reviewers are chosen (D5, PLAN.md)

**Current:** admins make people reviewers by hand on `/admin/people` (the allowlist). The app also **suggests** people who have earned it (5 accepted questions, 3 upheld error reports, at least 75% of reports upheld), but never promotes anyone automatically.

**Recommendation:**
- **Start:** a short list of clinicians you know personally.
- **Before giving reviewer status:** check each person's registration yourself (for UK doctors, the GMC's online register).
- **Later:** add a "verified clinician" step to the profile, as PLAN.md suggests ("can later be tied to verified clinicians").

## 6. Which exam or country next? (D6, PLAN.md)

**Current:** UKMLA, with a location tag on every question.

**Recommendation: stay with the UKMLA until every UKMLA topic has a good number of reviewed questions.** Then choose the next exam based on where your contributors and reviewers are: a bank needs local clinicians to review it against local guidance, so follow the community rather than the size of the market.

## 7. Numbers you may want to tune

These were chosen as sensible starting points while building. Each lives in one place in the code.

| Setting | Current value | Where |
| --- | --- | --- |
| Rating prompt shown after | about 1 in 3 answers, once per question | `web/lib/quality/prompt.ts` |
| "High-ranking" practice filter | quality score at least 0.5 | `web/lib/practice/select.ts` |
| Measured difficulty shown after | 20 people's first answers | `web/lib/difficulty/elo.ts` |
| "How hard was this?" asked | while under 20 answers, about 1 in 3 times | `web/lib/difficulty/elo.ts` |
| Reviewer suggestion bar | 5 accepted questions, 3 upheld reports, 75% upheld | `web/lib/trust/rules.ts` |
| Review due after | 365 days | `web/lib/review/rereview.ts` |
| Out of rotation at | open reports from 3 different people | `web/lib/review/rereview.ts` |
| Flagged as low-rated at | 20+ ratings averaging under about 2.6★ | `web/lib/review/rereview.ts` |

**Recommendation:** keep these until there's real usage, then look at the numbers in the review queue and adjust.
