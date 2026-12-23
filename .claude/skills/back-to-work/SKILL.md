---
name: back-to-work
description: Pick up RoleSnipe where it was left. Use when Juan says "back to work" or asks what's next.
---

1. Bring the branch up to date: `git fetch origin`, then `git pull --ff-only`, or `git merge --ff-only origin/main` on a new worktree branch without its own commits.
2. Read `docs/status.md` and run `npm run health`.
3. If Juan's message names a task, start it. Otherwise tell him in a few lines where things stand, anything `health` found, and the next action you recommend.

If `health` finds a problem, report it with the likely cause. Look deeper only if Juan asks, or if new jobs have stopped reaching the site.
