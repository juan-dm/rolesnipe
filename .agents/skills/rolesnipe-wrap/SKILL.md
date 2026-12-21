---
name: rolesnipe-wrap
description: Review and document a RoleSnipe handoff when the user asks to wrap up or hand work to Claude Code.
---

1. Check the branch and review the diff including new files. Use the criteria in `.claude/agents/code-reviewer.md` and run the relevant checks. Report outstanding issues and checks that need credentials or a live environment.
2. Update `docs/status.md` with what shipped, what is still pending and one next action. Distinguish local commits, remote branches, previews and production. Put decisions in `docs/decisions.md` and useful failures in `docs/what-broke.md`. If a build step is complete, follow the build-note outline in `.claude/skills/wrap-up/SKILL.md`.
3. Check that the diff excludes local credentials, private files and raw chat history. Commit or push when requested. A branch push can trigger a Vercel preview. Keep production deployment and schema approval separate.
4. Report the branch, commit if applicable, checks, and next action.
