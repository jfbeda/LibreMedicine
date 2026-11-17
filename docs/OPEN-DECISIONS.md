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

## 4. Review step (D4, D5, PLAN.md)

**Decided by you on 17 November 2026:** there is no review step and no reviewers. Questions go straight into the bank; anyone signed in can edit them, and poor questions sink through ratings and error reports. Admins handle error reports and spam. Nothing to decide.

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
| Out of rotation at | open reports from 3 different people | `web/lib/moderation/flags.ts` |
| Shown less often in practice | 10+ ratings averaging under about 2.6★ (a quarter of the usual weight) | `web/lib/quality/ranking.ts` |
| Hidden from practice and lists | 20+ ratings averaging under 2★ (admins can keep it visible) | `web/lib/quality/ranking.ts` |
| New questions rank as | middle (score 0.5) until 3 ratings | `web/lib/quality/ranking.ts` |
| Saves per person per hour | 30 | `supabase/migrations/0009_open_bank.sql` |

**Recommendation:** keep these until there's real usage, then look at the numbers in the review queue and adjust.
