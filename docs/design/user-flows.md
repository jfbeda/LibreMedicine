# User flows

> **Updated 17 November 2026:** the review step has been removed at the owner's request. Questions go straight into the bank, anyone signed in can edit them, and poor questions sink through ratings and error reports (see [PLAN.md](../../PLAN.md)). Sections below that describe reviewers, review labels or a review queue are kept as a record of the earlier design and no longer apply; the review queue is replaced by an admin Moderation page for error reports.

_Last updated: 17 November 2026._

Three core flows for the first release, matching [PLAN.md](../../PLAN.md) and the screens in [screens.md](screens.md). Unreviewed questions are hidden unless the user opts in (provisional decision D4 in [DECISIONS.md](../../DECISIONS.md)).

## 1. First visit to first answered question

Login is required before answering anything (PLAN.md, "Accounts").

```mermaid
flowchart TD
    A["Visitor opens /"] --> B{"Signed in?"}
    B -- yes --> T["/topics"]
    B -- no --> C["Reads pitch, clicks Log in or sign up"]
    C --> D["/login"]
    D --> E{"Method"}
    E -- "Email sign-up" --> F["Confirm email via link"] --> G["/auth/callback"]
    E -- "Email sign-in" --> G
    E -- "Continue with Google" --> H["Google consent"] --> G
    G --> I{"Session OK?"}
    I -- no --> J["Clear error shown on /login"] --> D
    I -- yes --> K["Profile created on first sign-in (role: user)"]
    K --> T
    T --> L["Chooses a topic: /topics/[tag]"]
    L --> M{"Show unreviewed? (off by default)"}
    M -- off --> N["Reviewed questions only"]
    M -- on --> O["Reviewed and unreviewed, clearly labelled"]
    N --> P["Opens /questions/[id]"]
    O --> P
    P --> Q["Chooses an option, Submit answer"]
    Q --> R["Attempt saved; sees right/wrong, explanation, references"]
    R --> S{"Rating prompt shown this time?"}
    S -- yes --> U["Rates or skips"] --> V["Next question"]
    S -- no --> V
```

## 2. Writing a question

Questions written on the site go straight into the bank (PLAN.md, "Content model").

```mermaid
flowchart TD
    A["Signed-in user opens /submit"] --> B["Writes stem, options, answer, explanation, references"]
    B --> C{"Checks pass? (shared JSON Schema and plain-language rules)"}
    C -- no --> B
    C -- yes --> D["Saved and live at once"]
    D --> E["Appears in practice and topic lists"]
    D --> F["Copied into questions/ in the repository so the bank stays forkable"]
```

## 3. Fixing a mistake

```mermaid
flowchart TD
    A["User answers a question"] --> B{"Something wrong?"}
    B -- "I can fix it" --> C["Edit the question (saved as a new version with history)"]
    C --> D["Live at once; admins can revert"]
    B -- "I'm not sure" --> E["Report an error (reason, details, source)"]
    E --> F{"Open reports from 3+ different people?"}
    F -- yes --> G["Out of rotation until fixed"]
    F -- no --> H["Stays live; shown on the Moderation page"]
    G --> C
    A --> I["Rates the question"]
    I --> J["Low ratings: shown less often, then hidden"]
```
