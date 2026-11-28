# Owner decisions

_Last updated: 28 November 2026._

These were the choices only the project owner could make. All of them are now decided. The full log is in `DECISIONS.md` (D1 to D6). If a new owner decision comes up, add it here with the options and a recommendation.

## Decided

| # | Decision | Decided | What follows from it |
| --- | --- | --- | --- |
| D1 | Code licence: **AGPL-3.0** (was MIT, provisional) | 28 Nov 2026 | Task 21.1 switches the licence. Nobody can run a modified copy of the site without sharing their changes, matching the share-alike questions. |
| D2 | Question licence: **CC BY-SA 4.0**, confirmed | 28 Nov 2026 | No change. It is also the licence that lets questions use any image from Wikimedia Commons, including edited ones (credits: task 21.3). |
| D3 | Login: **email and password only, for now** | 28 Nov 2026 | Task 21.4 hides "Continue with Google" behind a setting, so it can be switched on later without code changes. University sign-on only if a university asks to partner. |
| D4, D5 | **No review step and no reviewers** | 17 Nov 2026 | Questions go straight into the bank; anyone signed in can edit, and poor questions sink through ratings and error reports. Admins handle reports and spam. |
| D6 | Exam: **UKMLA only, for now** | 28 Nov 2026 | Every question keeps its location tag. Choose the next exam once the UKMLA topics are well covered, following where contributors are rather than the size of the market. |

Also decided on 28 November 2026: the name "LibreMedicine" and the logo are kept for the official project, and forks must use another name (task 21.2). Registering a trade mark is not planned for now (in TODO.md's Parked list).

## Numbers to tune after the beta

These were chosen as sensible starting points while building. **The owner's decision (28 Nov 2026): keep them until there is real usage from the beta, then review them against the numbers** (a Parked item in TODO.md). Each lives in one place in the code.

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
