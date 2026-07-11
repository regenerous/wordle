---
name: sync
description: After I merge PRs on GitHub, bring master up to date locally
---

Use the devops custom agent to: git switch master, git pull, confirm the
merged tasks show Status MERGED on the board, run npm test, and report
the project's current state: tasks merged / approved / in progress /
todo, and what $build would pick up next.
