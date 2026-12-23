# Working on RoleSnipe with Claude Code and Codex in T3 Code

The repo is [juan-dm/rolesnipe](https://github.com/juan-dm/rolesnipe). On the Mac it lives in `~/job-radar`, its first name. T3 Code runs both agents from there. The current state of the build is in `docs/status.md`, never here.

## The rules

1. **One task, one thread.** Each new thread gets its own worktree (a separate copy of the repo) and its own branch, so the agents can't overwrite each other. `t3.json` sets this up.
2. **Branch → preview → yes → live.** A pushed branch gets a Vercel preview. Juan looks at it and says yes. Only then does it reach `main`, which is the live site.
3. **Notes live in Git.** `docs/status.md` (where we are), `docs/decisions.md` (why), `docs/what-broke.md` (failures). Either agent can pick up from them.

## Who does what

| Job | Agent |
| --- | --- |
| Building features, UI, anything across many files | Claude Code |
| Second opinion on a branch before merging | The agent that didn't write it |
| Small, well-described fixes | Either, whichever has usage left |

## A task from start to finish

1. New thread, pick the agent, describe the task. The Setup action copies the local files and installs the packages first.
2. For a roadmap task, the agent pushes its branch straight away and opens a draft pull request with the task number, so the night shift leaves it alone. Then it works and runs `npm run check`.
3. For changes to sign-in, user data, the database or the crawler, start a second thread with the other agent: "Review branch X against main. Don't edit."
4. Juan opens the preview, says yes, and the agent merges the pull request. `main` accepts nothing else.
5. Settle the thread. T3 Code removes its worktree if nothing is using it.

Starting a session: the `back-to-work` skill. Ending one, or handing over: `wrap-up`. Both names work in both agents, and each routine has one copy, in `.claude/skills/`.

**Day and night hand over to each other.** At 2:00 an agent works alone from [night-shift.md](night-shift.md), with Codex beside it on its own tasks. In the morning `back-to-work` starts from its Night report: what to approve, what to do next. In the evening `wrap-up` pushes everything and writes "For tonight": what to do first and what to leave alone. Juan's branches are off limits at night unless he comments `night shift: continue this`.

**Switching agents halfway:** run `wrap-up` first, then change the model in the thread. T3 Code passes on a shortened version of the chat, so the notes in Git carry the detail.

## What a new worktree gets

T3 Code only runs scripts saved in its own project settings. It lists the ones in `t3.json`, but each has to be imported once, by hand: open a RoleSnipe thread, click **Actions** at the top, and under **From t3.json** click **Setup**. Until then new worktrees start empty and the agent runs `bash scripts/worktree-setup.sh` itself. After changing the Setup entry in `t3.json`, change the imported copy too.

`scripts/worktree-setup.sh` copies `.env.local`, `CLAUDE.local.md`, `.claude/settings.local.json`, `private/build-plan.md`, the frozen scoring files in `evals/data/` and the Supabase link from the main checkout. All are ignored by Git. `.env.local` holds the key that can write to the production database, so treat a worktree like the main checkout. Other `private/` files stay in `~/job-radar/private/`.

With two dev servers running, the second one moves to another port. If Google sign-in then fails, stop the other server and test on `localhost:3000`: Supabase only sends people back to addresses on its allow list.

## Agent setup

Both agents read `AGENTS.md`; `CLAUDE.md` only imports it. Claude Code's reviewer is `code-reviewer`, Codex's is `rolesnipe-reviewer`. Codex's connectors are in `.codex/config.toml`.

Codex connectors need one sign-in each: `codex mcp login rolesnipe_supabase` and `codex mcp login rolesnipe_vercel`.

`rolesnipe-react` and `rolesnipe-postgres` adapt pinned guidance from [Vercel](https://github.com/vercel-labs/agent-skills/tree/18e8440f8e9eebe072fe1617bf19af957e942a97/skills/react-best-practices) and [Supabase](https://github.com/supabase/agent-skills/tree/c9be0e931b7930f7d02126d04774d904c381e7d7/skills/supabase-postgres-best-practices).
