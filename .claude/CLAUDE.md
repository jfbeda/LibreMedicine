# Working rules for LibreMedicine

## Autonomy
- Work through TODO.md from top to bottom. Tick each task (`- [x]`) as soon as it is done.
- Do not ask me questions mid-task. Choose the most reasonable option, and log each non-obvious choice (what, why) in DECISIONS.md so I can review it later.
- Commit to git after each completed task with a clear message.
- If a task is genuinely blocked (needs an account, API key, or a decision only I can make), write the blocker in BLOCKERS.md, tick nothing for that task, and move on to the next one.

## Medical content rules (important)
- Never invent references, guideline numbers or statistics. Cite only sources you are certain exist, otherwise leave the reference blank and add `needs-reference`.
- Every question you write must be original (not copied or closely paraphrased from any paid bank or textbook) and must carry `status: draft-needs-clinical-review` in its front matter. Nothing is publishable until a human clinician reviews it.

## The "add remaining tasks" item
- When you reach it, add any follow-up tasks you discovered as new `- [ ]` lines, then tick the item itself. Do not leave it permanently unticked, or the loop will never end.
