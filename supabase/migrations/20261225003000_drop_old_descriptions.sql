-- Closed jobs keep less text (docs/roadmap.md, B10), so the database stays inside
-- the free 500 MB as companies are added.
--
-- What it adds: one function that empties `description` on jobs that closed over
-- 90 days ago, at most 200 per call, the longest closed first. app/api/classify
-- calls it every hour.
--
-- What it never touches: the row itself. Title, company, link, location, countries,
-- first_seen_at, closed_at and the answers in job_extractions all stay, so next
-- season still shows when a company opened last year. Open jobs are never touched.
--
-- Applying this file changes no row. The first job closed on 17 December 2026, so
-- the first text goes on 17 March 2027.
--
-- If a job opens again after its text went, the crawler stores the text again:
-- description_hash is made from the description, so it is empty too, and that is
-- how the crawler knows (lib/crawler/diff.ts).

create function public.drop_old_descriptions()
returns integer
language sql
security definer
set search_path = ''
as $$
  with old as (
    select id
    from public.jobs
    where closed_at < now() - interval '90 days'
      and description is not null
    order by closed_at, id
    limit 200
    -- A crawl may be writing one of these jobs: leave it for the next hour.
    for update skip locked
  ), emptied as (
    update public.jobs j
    set description = null
    from old
    where j.id = old.id
    returning 1
  )
  select count(*)::integer from emptied
$$;
comment on function public.drop_old_descriptions() is 'Empties the description of jobs closed over 90 days ago, 200 at a time. Never deletes a row. Called every hour by app/api/classify.';

-- Only the server key may call it, never the website.
revoke all on function public.drop_old_descriptions() from public, anon, authenticated;
grant execute on function public.drop_old_descriptions() to service_role;
