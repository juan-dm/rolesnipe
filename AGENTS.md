<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# RoleSnipe

Early-career tech jobs in the UK, Spain, Germany, France and the Netherlands. Node 24, Next.js App Router, Supabase, Vercel and PostHog.

- Start with `CLAUDE.md` for the shared product rules, `docs/status.md` for the build plan's current step, and the latest entries in `docs/decisions.md` for branch-specific work. Check Git before acting on dated notes. See `docs/agent-workflow.md` for handoffs between tools.
- Explain the intended changes and affected files briefly before editing. Prefer small changes and plain explanations. Use Node 24 and run the relevant existing tests. The standard checks are `npm test`, `npm run lint`, `npx tsc --noEmit` and `npm run build`.
- Use public job-board feeds and APIs only. Check robots.txt and terms before any new host is used. Respect rate limits, send the project user agent, and keep raw job descriptions private. Keep the project's model usage on approved free tiers, meter requests, and rerun the documented evals after prompt or model changes.
- Keep secrets, private context and raw transcripts out of Git and user-facing logs. Preserve the current indexing and deployment settings unless Juan asks to change them.
- Use only read-only queries through the Supabase connector. For production schema changes, prepare a migration file and show the SQL, impact and linked CLI dry-run. Wait for Juan's explicit approval before applying it.
- Use separate checkouts for concurrent editing. Review changes before committing and keep handoff notes in `docs/status.md`, `docs/decisions.md` and `docs/what-broke.md`.

## Codex delegation

Astra leads the task, resolves ambiguous requirements, designs cross-cutting changes and verifies the final result. Delegate independent routine checks and inventories to `rolesnipe-runner` (Luna). Delegate bounded implementation and focused investigation to Sol, and use `rolesnipe-reviewer` (Sol) for a second opinion. Give each agent a precise brief, constraints and expected output. Keep edits in separate paths or worktrees. Group related small checks in one run and have the lead verify conclusions before relying on them.
