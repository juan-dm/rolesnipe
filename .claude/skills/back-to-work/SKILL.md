---
name: back-to-work
description: Start a RoleSnipe work session. Syncs with GitHub, loads the status notes and current step, checks the local setup, and states the single next action. Use when Juan says "let's get back to work" or runs /back-to-work.
---

# Back to work

Run these in order. Don't write or change any project code during this skill.

1. **Sync first.** Run `git fetch origin`. If the branch has an upstream, run `git pull --ff-only`. If it has none and no commits of its own (a new T3 Code worktree), run `git merge --ff-only origin/main`. Then run `git status --short` and list any uncommitted changes. If `origin/main` has commits this branch lacks, say so in the report.
2. **Load context.** Read `docs/status.md`. It's the source of truth for the current step and the next action, and it syncs between Juan's Mac and PC through GitHub. The build plan is already loaded through CLAUDE.local.md. If CLAUDE.local.md's "Current step" line disagrees with docs/status.md, docs/status.md wins.
3. **Local setup.**
   - If `node_modules/` or `.env.local` is missing in a T3 Code worktree, run `bash scripts/worktree-setup.sh`. In the main checkout, run `npm ci`.
   - Check that `.env.local` exists and contains the variable names listed in `.env.example`. Never print the values.
4. **Crawl, classify and privacy inbox health.** `classify` is the hourly job that fills in new listings with local rules (`lib/extract/local.ts`); it replaced the Gemini `extract` schedule on 22 Dec 2026, which must stay off (docs/privacy-launch.md). Nothing alerts Juan when a scheduled run fails, so check both here. Run this read-only query with the Supabase connector's `execute_sql` (project `vosaysttcucknfvttyvt`). Only `select`: never change data in this skill. The `ats` list is the systems in `READERS` (`lib/crawler/readers.ts`); update it if that changes.
   ```sql
   select
     (select max(started_at) from public.crawl_runs where trigger = 'schedule') as last_scheduled_run,
     (select count(*) from public.crawl_runs
        where started_at > now() - interval '24 hours'
          and (error is not null
               or (finished_at is null and started_at < now() - interval '10 minutes'))) as failed_runs_24h,
     (select count(*) from public.crawl_state s
        join public.companies c on c.id = s.company_id
        where s.error is not null and c.ats <> 'unknown') as boards_failing_now,
     (select count(*) from public.companies c
        left join public.crawl_state s on s.company_id = c.id
        where c.board_verified_at is not null
          and coalesce(c.ats_board_id, '') <> ''
          and c.ats in ('greenhouse', 'lever', 'ashby', 'workable', 'personio', 'recruitee', 'teamtailor')
          and (s.crawled_at is null or s.crawled_at < now() - interval '26 hours')) as boards_not_read_26h,
     (select max(started_at) from public.extraction_runs
        where trigger = 'schedule' and provider = 'local') as last_scheduled_classify,
     (select count(*) from public.extraction_runs
        where provider = 'local' and started_at > now() - interval '24 hours'
          and (error is not null
               or (finished_at is null and started_at < now() - interval '10 minutes'))) as failed_classify_runs_24h,
     (select coalesce(sum(jobs_done), 0) from public.extraction_runs
        where provider = 'local' and started_at > now() - interval '24 hours') as jobs_classified_24h,
     (select count(*) from public.extraction_runs
        where provider <> 'local' and trigger = 'schedule'
          and started_at > now() - interval '24 hours') as extract_runs_24h,
     (select count(*) from public.privacy_requests) as privacy_requests_pending;
   ```
   Then run `npm run extract -- --dry-run` on Node 24 (`source ~/.nvm/nvm.sh && nvm use 24`). It runs the same rules, only reads the database and sends nothing to any AI. `eligible` is the number of new or changed listings the next `classify` run will publish.
   - `boards_not_read_26h` above 0 is the one that matters: the "every board about once a day" promise is broken, whatever the cause.
   - `last_scheduled_run` more than 1 hour old (runs are every 30 minutes) means the scheduler stopped: schedule disabled, or a broken deploy. Null means the scheduled crawl isn't live yet.
   - `failed_runs_24h` counts whole runs that crashed (an error) or never finished (cut off at the time limit). Should be 0.
   - `boards_failing_now` counts boards whose last try failed. One now and then is normal (a feed was briefly down); the same board failing for a day also shows in `boards_not_read_26h`.
   - `last_scheduled_classify` more than 90 minutes old (runs are hourly at :20, up to 15 minutes late) means the schedule stopped: schedule disabled, a broken deploy, or a crash before the run's row is written (Vercel's schedule history shows those as failed). A run writes a row even when it had nothing to do. Null means `classify` isn't live yet.
   - `failed_classify_runs_24h` counts runs that crashed (the reason is in `extraction_runs.error`) or never finished. Should be 0. The next run picks up what a failed one missed.
   - `jobs_classified_24h` is how many listings got details. A few to a few dozen a day is normal; 0 for a whole weekday while the crawl keeps adding jobs points at the rules.
   - `extract_runs_24h` must be 0. Above 0 means the Gemini schedule is back on: tell Juan first.
   - `privacy_requests_pending` is how many people wait for an answer about their data. A row stays until the request is resolved, and nothing notifies Juan. Above 0: put it first in the report, and Juan opens the table in the Supabase dashboard. Count only: never select or print the rows, they hold email addresses.
   - `eligible` above about 20 at two sessions in a row means `classify` isn't keeping up or isn't saving.
   - If anything is off, look up the details (`crawl_runs.error`, `crawl_state.error`, `extraction_runs.error`) before reporting.
5. **Report to Juan in 8 lines or fewer:**
   - Where we are: current step, and what was done last time.
   - Crawl health in one line, classify health in one line and the number of pending privacy requests: the numbers, or what's wrong.
   - Anything blocking, for example a missing `.env.local` variable, uncommitted work, or a paused Supabase project (give the dashboard link: https://supabase.com/dashboard/project/vosaysttcucknfvttyvt).
   - The single next action, and the plan for it in 2–3 plain sentences.
6. **Wait** for Juan to say go before writing any code.
