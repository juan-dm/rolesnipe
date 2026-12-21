---
name: rolesnipe-start
description: Resume RoleSnipe work, reconcile the branch and handoff notes, and optionally check scheduled crawl and extraction health read-only.
---

1. Read `AGENTS.md`, `CLAUDE.md`, `docs/agent-workflow.md` and `docs/status.md`. Check the current branch, dirty files, recent commits and the matching entries in `docs/decisions.md`. Compare with the branch intended for the task before pulling or choosing work.
2. Check Node 24, installed dependencies and the names of variables required for the task. Keep values private.
3. For a live health check, use the read-only SQL in `.claude/skills/back-to-work/SKILL.md` through the project-scoped Supabase connector. Follow that file's thresholds. Use the extraction dry-run for backlog only if its environment is configured. Report which checks are local and which were verified live.
4. State the current branch, the last completed work, any blockers and one concrete next action. Continue with the user's requested scope.
