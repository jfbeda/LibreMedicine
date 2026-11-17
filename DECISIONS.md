# Decisions

Purpose: a log of non-obvious choices made while building LibreMedicine (what, when, why), so the owner can review and confirm or reverse them.

## Provisional defaults (owner to confirm)

All recorded 2026-11-17. Each is **provisional, owner to confirm**.

| # | Decision | Reason |
| --- | --- | --- |
| D1 | Code licence: **MIT** | PLAN.md names MIT as the simplest option; easy to switch to AGPL before outside code contributions arrive. |
| D2 | Question licence: **CC BY-SA 4.0** | Stated in PLAN.md; keeps credit with contributors and keeps adaptations open. |
| D3 | Login: **email and Google** (no university SSO yet) | Both are built into Supabase Auth; university SSO needs per-institution setup. |
| D4 | Unreviewed questions are **hidden unless the user opts in** | Safer default for a medical resource while accuracy depends on review. |
| D5 | First reviewers: **an allowlist of maintainers set by the owner** | Solves the bootstrap problem before any trust levels have been earned. |
| D6 | First exam **UKMLA**; **location tag on every question** | Decided in PLAN.md; the location tag lets the bank widen to other countries without changing format. |

## Build log

