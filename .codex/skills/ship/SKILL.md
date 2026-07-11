---
name: ship
description: Have devops turn APPROVED task(s) into a pull request
---

Use the devops custom agent to ship the task named after `$ship` (or, if no task is named, every task
currently APPROVED in docs/TASKS.md — one branch and one PR per task).
Report each PR URL. Remind me that merging is my job, and after I merge,
I should run $sync.
