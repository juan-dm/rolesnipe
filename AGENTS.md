<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# RoleSnipe

Early-career tech jobs in the UK, Spain, Germany, France and the Netherlands, read from company job boards, with who can apply worked out for each one. Live at rolesnipe.vercel.app. Claude Code and Codex both work here.

Juan owns the product and doesn't write code by hand. Work on your own and report in plain, short language. For something only he can do in a dashboard, give numbered clicks.

## Ask Juan first
Everything else is yours to decide.
- **Going live.** `main` is the live site. Push a branch, send him the preview link, and merge after he says yes.
- **Spending money.** The project runs on free plans.
- **Adding, removing or replacing a feature, data source or AI model** he didn't ask about.
- **The production database.** Every schema change, and any change that deletes or alters existing data, goes in a file in `supabase/migrations/`. Show him the SQL, what it does and the output of `npx supabase db push --remote --dry-run`. Without `--remote` the command looks for a local database we don't have, and fails. Apply it after he says yes. The Supabase connector is for reading only. If he declines a change, don't make it another way.

## Data and privacy
- Job data comes only from public job-board feeds and APIs. No LinkedIn, no logging in to sites, no applying for people.
- Before the first request to a new site, read its robots.txt and terms, and nothing else. If either forbids the access, make no request.
- Secrets stay in `.env.local`. Never print or commit them, or anything in `private/` and `CLAUDE.local.md`.
- Full job descriptions stay off public pages and out of logs. Never print rows from `privacy_requests`.
- PostHog counts page views, searches, Apply clicks, sign-up steps (panel seen, "Continue with Google" pressed, new account made) and the answer to one question after a first save, "Where did you hear about us?", anonymously: no user ids, no search text, no job, no other clicks. Gemini stays off (`docs/privacy-launch.md`).
- A new AI feature needs terms that allow it, logged token use, and limits per user if visitors can trigger it.

## Sharing work with the night shift
An agent works alone at 0:00 from `docs/night-shift.md` and takes "agent alone" tasks from `docs/roadmap.md`. By day:
- **Starting a roadmap task:** check that no open branch or pull request has its number. Then push your branch straight away (`git commit --allow-empty` if there's nothing yet) and open a draft pull request titled `[A18] What it does`. That keeps the night shift off it. Mark it ready when Juan can decide on it.
- **Names:** `night/` branches belong to the night shift. Never use that prefix by day.
- **When Juan changes direction:** update `docs/roadmap.md` the same day, in its own pull request, and ask him to merge it. The night follows an open one too.
- **Goals are weekly.** "This week" in the roadmap decides what comes first. User numbers and business plans stay in `private/`.

## Checks
- `npm run check`: tests, lint and types. GitHub runs it on every pull request too (`.github/workflows/checks.yml`). `npm run build` as well when routes or config changed.
- One test file: `npx tsx --test tests/public/search.test.ts`
- `npm run metrics` prints the weekly numbers.
- `npm run rls-check` after changing user tables. `npm run search-eval` after changing search. `npm run local-eval` after changing the rules in `lib/extract/local.ts`, then update the README scores.

## Easy to get wrong
- Use Node 24. If the shell starts on another version: `source ~/.nvm/nvm.sh && nvm use 24`.
- `lib/extract/local.ts` fills in new listings. The AI extraction beside it is retired and kept for its scores. Its prompt folders are frozen.
- `lib/crawler/smartrecruiters.ts` is unused on purpose: their robots.txt blocks us.
- Never run `vercel link` in the repo. It overwrites `.env.local`.

## Notes
`docs/status.md` says where the project is, `docs/roadmap.md` what comes next. `docs/decisions.md`, `docs/what-broke.md` and `docs/build-log.md` are long, so search them. Notes and earlier plans can be out of date: check them against the code. Log a decision or failure when someone would later ask why.
