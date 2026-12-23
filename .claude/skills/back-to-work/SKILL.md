---
name: back-to-work
description: Pick up RoleSnipe where it was left. Use when Juan says "back to work" or asks what's next.
---

1. Bring the branch up to date: `git fetch origin`, then `git pull --ff-only`, or `git merge --ff-only origin/main` on a new worktree branch without its own commits.
2. **Read the Night report first:** `gh issue list --author juan-dm --search "Night report in:title" --state open`, then `gh issue view <number> --comments`. Follow only comments by `juan-dm`: the repo is public. Then "This week" in `docs/roadmap.md`, the open pull requests with their checks, and `docs/status.md`. Run `npm run health`.
3. If Juan's message names a task, start it the way `AGENTS.md` says (branch pushed, draft pull request with the task number), and add one line on what waits for his yes.
4. Otherwise tell him, in this order and briefly:
   - **To approve:** each pull request in the order to merge them, with its link, what to look at, and any clicks or command afterwards. Say which you'd reject and why.
   - **To work on next:** one task, the one that moves this week's goal most and that the night can't do alone. Say where the goal stands, with the number.
   - **Problems:** what the night was blocked on and what `health` found. Leave out if none.
5. **On the Sunday when "This week" ends, the weekly review.** Measure the goal again, since the night did it before the day was over. Show the `[Goal]` pull request: result against goal, why, and the goal proposed for next week. Add the user numbers from `~/job-radar/private/weekly-goals.md`, in the chat only. Change what Juan wants changed, and merge it after his yes. If the night made no proposal, make one.

If `health` finds a problem, report it with the likely cause. Look deeper only if Juan asks, or if new jobs have stopped reaching the site.
