# User flows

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

## 2. Submitting a question through to publication

Questions live as files in the repo; the web form opens a pull request so contributors never need git (PLAN.md, "Content model"). A question only reaches users as reviewed after a trusted reviewer approves it.

```mermaid
flowchart TD
    A["Signed-in user opens /submit"] --> B["Fills in stem, options, answer, explanation, tags, location, exam, difficulty, references"]
    B --> C["Ticks contributor confirmation: original work, CC BY-SA 4.0"]
    C --> D["Submit"]
    D --> E{"Passes validator rules?"}
    E -- no --> F["Field errors shown"] --> B
    E -- yes --> G["Server opens a pull request with the new question file (status: draft-needs-clinical-review)"]
    G --> H["Appears in /review as NEW SUBMISSION"]
    H --> I["Reviewer (not the author) works through the clinical review checklist"]
    I --> J{"Decision"}
    J -- "Request changes" --> K["Author notified with comments"] --> B
    J -- "Approve" --> L["status: reviewed, last_reviewed: today"]
    L --> M["Pull request merged"]
    M --> N["Live: shown as Reviewed; author credited as contributor"]
    N --> O["Users answer and rate; difficulty and quality scores update"]
```

## 3. Reporting an error through to re-review

An error report, or a review date that has become too old, sends a question back to the queue (PLAN.md, "Quality" and "Medical accuracy and review").

```mermaid
flowchart TD
    A["User on /questions/[id] after answering"] --> B["Clicks Report an error"]
    B --> C["Gives a reason and, ideally, a source"]
    C --> D["Report saved, linked to question and user"]
    S["Scheduled check: last_reviewed older than the set age"] --> E
    D --> E["Question appears in /review as ERROR REPORT or REVIEW OUT OF DATE"]
    E --> F{"Serious enough to pull now?"}
    F -- yes --> G["Reviewer withdraws it from rotation"] --> H
    F -- no --> H["Reviewer checks reports against current guidance and the checklist"]
    H --> I{"Outcome"}
    I -- "No error found" --> J["Report closed; last_reviewed updated"] --> L
    I -- "Error confirmed" --> K["Fix made via pull request; re-reviewed"]
    K --> L["Back in rotation as Reviewed, new last_reviewed date"]
    J --> M["Reporter told the outcome"]
    K --> M
```
