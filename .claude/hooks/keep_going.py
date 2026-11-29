#!/usr/bin/env python3
"""Stop hook: keep Claude working while TODO.md has unticked tasks.

Claude Code runs this when Claude is about to end its turn. If unticked
"- [ ]" items remain, we print a block decision and Claude carries on.

Safety valves (so it can never loop forever or burn usage pointlessly):
  - allows the stop if no task got ticked for MAX_STALLS blocks in a row
  - allows the stop after MAX_TOTAL blocks overall
Edit the constants below to taste.
"""
import json
import os
import re
import sys

TODO_FILE = "TODO.md"
MAX_STALLS = 3   # blocks in a row with no task ticked -> let Claude stop (and ask you)
MAX_TOTAL = 60   # absolute cap on blocks per run

try:
    data = json.load(sys.stdin)
except Exception:
    data = {}

project = os.environ.get("CLAUDE_PROJECT_DIR") or data.get("cwd") or os.getcwd()
todo_path = os.path.join(project, TODO_FILE)
state_path = os.path.join(project, ".claude", "keepgoing_state.json")


def load_state():
    try:
        with open(state_path) as f:
            return json.load(f)
    except Exception:
        return {"last_open": None, "stalls": 0, "total": 0}


def save_state(s):
    os.makedirs(os.path.dirname(state_path), exist_ok=True)
    with open(state_path, "w") as f:
        json.dump(s, f)


def reset():
    save_state({"last_open": None, "stalls": 0, "total": 0})


try:
    with open(todo_path, encoding="utf-8") as f:
        lines = f.read().splitlines()
except FileNotFoundError:
    sys.exit(0)  # no to-do file: don't interfere

open_tasks = [l for l in lines if re.match(r"^\s*- \[ \]", l)]

if not open_tasks:
    reset()
    sys.exit(0)  # everything ticked: let Claude stop

state = load_state()
state["total"] += 1
if state["last_open"] is not None and len(open_tasks) >= state["last_open"]:
    state["stalls"] += 1
else:
    state["stalls"] = 0
state["last_open"] = len(open_tasks)

if state["stalls"] >= MAX_STALLS or state["total"] > MAX_TOTAL:
    reset()
    sys.exit(0)  # no progress / cap hit: let Claude stop and report

save_state(state)

next_task = re.sub(r"^\s*- \[ \]\s*", "", open_tasks[0]).strip()
reason = (
    f"{len(open_tasks)} task(s) in {TODO_FILE} are still unticked. "
    f"Do not stop and do not ask me questions: make the most reasonable choice, "
    f"note it in DECISIONS.md, and continue. "
    f"Shell rule: run ONE simple command per call. Never chain with ; && || or pipes, "
    f"never add echo exit codes, never cd. Use .venv/bin/python, .venv/bin/pip, .venv/bin/pytest."
    f"Next task: {next_task} "
    f"When it is finished, change its '- [ ]' to '- [x]' in {TODO_FILE}, then move on to the next one."
)
print(json.dumps({"decision": "block", "reason": reason}))
sys.exit(0)
