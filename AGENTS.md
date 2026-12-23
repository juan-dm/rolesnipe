<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# RoleSnipe

Early-career tech jobs in the UK, Spain, Germany, France and the Netherlands. Node 24, Next.js App Router, Supabase, Vercel and PostHog.

`CLAUDE.md` holds the product rules, hard rules and autonomy rules for every agent, Codex included. Codex: read it before the first change of a session.

- Start with Git status and the files relevant to the request. When resuming project work, run the `back-to-work` skill. Search `docs/status.md`, `docs/decisions.md` and `docs/what-broke.md` for specific questions instead of reading them whole.
- One task, one thread, one branch. Two agents never edit the same checkout at the same time. See `docs/agent-workflow.md`.
- `main` is the live site. Merge or push to it only after Juan says yes.
- Explain the intended changes and affected files briefly before editing. Prefer small changes and plain explanations. Run `npm run check` before every push, and `npm run build` when pages, routes or config changed.
- Before contacting a new host, read only its robots.txt and terms first and honor both. Respect rate limits, send the project user agent, and keep raw job descriptions private. Keep model usage on approved free tiers, meter requests, and rerun evals after extraction prompt, rule or model changes.
- Keep secrets, private context and raw transcripts out of Git and user-facing logs. Preserve the current indexing and deployment settings unless Juan asks to change them.
- Use only read-only queries through the Supabase connector. For production schema changes, prepare a migration file and show the SQL, impact and linked CLI dry-run. Wait for Juan's explicit approval before applying it.
- Removing or replacing a feature (an AI model, analytics, a data source) is Juan's decision. Give the reason and a recommendation, then wait.

## Codex delegation

Use one agent for routine tasks. Run searches, tests and lint directly, batch related checks, and keep tool output focused on results or errors. Use a focused subagent when requested or when independent work clearly benefits from a separate pass, such as a substantial auth or data-access review. Give it only the relevant paths, constraints and expected output. Reserve higher reasoning effort for difficult debugging, architecture and release risks.
