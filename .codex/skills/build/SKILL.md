---
name: build
description: Run the build loop on the next task (or a named task, e.g. $build T3)
---

Run one full build-review cycle:
1. Pick the task: the task named after `$build` if given, else the first TODO task in
   docs/TASKS.md whose dependencies are all MERGED or APPROVED. If it's
   tagged [UI], the ui-designer custom agent implements it; otherwise the
   coder subagent does.
2. When it reaches NEEDS_REVIEW, use the reviewer custom agent on it.
3. If CHANGES_REQUESTED: send it back to the implementing custom agent with
   the review file, then review again. Maximum 3 review cycles — after
   that, stop and escalate to me with both sides' arguments.
4. When APPROVED: report the task ID, what changed, and the review
   verdict. Then STOP. Do not start another task and do not ship —
   `$ship` is a separate human decision.
