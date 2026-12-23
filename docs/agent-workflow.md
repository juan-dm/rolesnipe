# Working on RoleSnipe with Claude Code and Codex

The repo is [juan-dm/rolesnipe](https://github.com/juan-dm/rolesnipe). It started in a folder named `job-radar` on the Mac. The product name is RoleSnipe.

## Where to start

1. Read `AGENTS.md`, `CLAUDE.md` and `docs/status.md`. Check the current branch and the last few commits. Follow the newest relevant decision in `docs/decisions.md`.
2. Work from the branch with the code you intend to change. To work in parallel, give each agent its own branch and checkout. On Juan's Mac, Claude Code uses `~/job-radar` and Codex has a linked checkout at `~/Documents/Codex/RoleSnipe`, started from `ui-second-pass` at `f223e56`.
3. Hand off a branch and commit, the checks that ran, and one next action. Update the three shared notes files when a decision, failure or status changes. Keep local credentials, private notes and raw chat exports outside Git.

## Current handoff

The crawler gathers public job postings, then local rules (the hourly `classify` schedule) record structured eligibility fields. Gemini, which did this until 22 Dec, is off for good. The public Supabase view feeds search and company pages. Signed-in users can save roles, set a profile and use the application board. Vercel hosts the app and schedules the crawler and extractor. PostHog counts page views anonymously.

The latest UI, logos and search changes are on `ui-second-pass`. Search now ranks typed words, handles typos, supports several cities and can use description scores while keeping the text private. The last Claude Code report said the branch was pushed as `f223e56` and the preview had yet to be verified in a browser. That report also marked `20261221190000_search_text_hardening.sql` as pending approval. Check its current status read-only before relying on that history. Step 8, the match agent, is parked until launch. The extraction role-family score is 87% versus a 90% target. Codex kept the existing UI, fixed navigation and focus on its local branch, and completed the fresh 20-query search eval. The first run found relevant jobs in the top ten for 10 of 17 answerable queries. Keep this set for evaluation and create separate development queries for search improvements.

## Equivalent workflows

| Claude Code | Codex |
| --- | --- |
| `/back-to-work` and `/wrap-up` | `$rolesnipe-start` and `$rolesnipe-wrap` |
| `code-reviewer` | Built-in `/review` or the read-only `rolesnipe-reviewer` subagent |
| `runner` | `rolesnipe-runner` uses Luna for mechanical checks with Node 24 |
| GSAP references | `$rolesnipe-gsap` points to the same pinned references in `.claude/skills` |
| shadcn, Supabase and Vercel | Project-scoped MCP configuration in `.codex/config.toml` |
| Superpowers, Caveman | Both projects provide Codex support. RoleSnipe uses its own review, handoff and plain-language conventions by default. |
| Claude-Mem | Upstream supports Codex CLI. Shared Git notes are the handoff record for this setup. |
| Graphify | Graphify supports project-scoped discovery in Codex. [Upstream Codex support](https://github.com/Graphify-Labs/graphify/blob/v8/README.md) |

In Claude Code, run the review from the checkout you intend to review. Use `/codex:review --background --scope working-tree` for uncommitted changes. For a committed handoff, specify the agreed base commit, for example `/codex:review --background --base f223e56` for the Codex setup branch. Get the result with `/codex:status` and `/codex:result`. For one chat whose exact history matters, `/codex:transfer` imports the current Claude **Code** session into a resumable Codex thread. Review the conversation before transferring it. For implementation, start Codex in its own checkout and give it the specific task. The plugin's review gate is optional and is off. [Official plugin](https://github.com/openai/codex-plugin-cc)

## Codex model routing

New trusted RoleSnipe sessions default to GPT-6.3 Astra. The lead makes difficult decisions and checks the final result. GPT-6.2 Sol is the default subagent and the model for the focused reviewer. The runner uses GPT-6 Luna for test runs, lint and file inventories. Group related checks and delegate work with clear boundaries. The selected model in an existing chat takes effect for that chat. These defaults control Codex project work. [Codex subagents](https://learn.chatgpt.com/docs/agent-configuration/subagents)

## Local setup

- Install the locked dependencies with `npm ci` on Node 24. On a fresh checkout, run `npx next typegen` before a standalone TypeScript check. Use `.env.example` for the expected variable names. Supply credentials locally if a task needs them. A fresh worktree starts without the original checkout's ignored files.
- In the desktop app use **Projects → + → Local** and choose the RoleSnipe checkout. In a terminal use `codex -C ~/Documents/Codex/RoleSnipe`.
- Codex loads the project connector settings for trusted folders. shadcn uses the installed dependency. For live checks, complete OAuth for `rolesnipe_supabase` and `rolesnipe_vercel` through MCP settings, or run `codex mcp login <name>` from the checkout. Supabase is scoped to RoleSnipe with read-only database access. Use Vercel for preview and log inspection. [Codex MCP docs](https://learn.chatgpt.com/docs/extend/mcp)

## Added references

The `rolesnipe-react` and `rolesnipe-postgres` skills apply selected guidance from these pinned upstream sources.

- [Vercel React Best Practices](https://github.com/vercel-labs/agent-skills/tree/18e8440f8e9eebe072fe1617bf19af957e942a97/skills/react-best-practices) for React rendering and Next.js data loading. Use the installed Next.js docs for version-specific APIs.
- [Supabase Postgres Best Practices](https://github.com/supabase/agent-skills/tree/c9be0e931b7930f7d02126d04774d904c381e7d7/skills/supabase-postgres-best-practices) for queries, indexes, migrations and row-level access. The project's production approval process still applies.
