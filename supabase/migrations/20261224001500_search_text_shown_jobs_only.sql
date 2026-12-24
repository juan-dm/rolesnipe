-- The description search keeps only the jobs the site can show.
--
-- Why: job_search_text held a search vector for every job with a description
-- (5,031 on 24 Dec 2026), while public_jobs lists 319. A common word such as
-- "data" made the search open thousands of stored vectors, the search threw most
-- of them away, and now and then that took longer than the function's 2 s limit.
--
-- After this:
--  * a job has a row here exactly while it is in public_jobs (open, in our five
--    countries, with a usable answer) and has a description. public_jobs also
--    lists jobs the site's code hides later (level "other", closing date passed):
--    they stay in, as they do today, so every search gives the same answer;
--  * the row is brought up to date when one of those things changes: on `jobs`
--    the description, closed_at or countries; on `job_extractions` a new, moved
--    or removed answer, or its error. A new job has no answer yet, so inserting
--    jobs needs no trigger any more, and the crawler does less work per job.
--
-- Not changed: search_job_descriptions, any existing grant, and any row in `jobs`
-- or `job_extractions`. The rows removed here are copies made from
-- jobs.description and can be made again. The site's code needs no change, so
-- it works the same before and after.

-- Brings one job's row up to date.
-- It takes one shared lock first: a crawl can change the description at the same
-- moment as classify saves the job's first answer. Without the lock neither sees the
-- other's change, and the old words would stay searchable. With it the second one
-- waits until the first is saved, then reads what it wrote. It's one lock for the
-- whole search table, not one per job, so two batches can't block each other.
create or replace function public.refresh_job_search_text(target bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('public.job_search_text', 0));

  if exists (
    select 1
    from public.public_jobs p
    join public.jobs j on j.id = p.id
    where p.id = target and j.description is not null
  ) then
    insert into public.job_search_text (job_id, v)
    select j.id, to_tsvector('simple', translate(replace(lower(left(j.description, 500000)), 'ß', 'ss'), 'áàäâãéèëêíìïîóòöôõúùüûñç', 'aaaaaeeeeiiiiooooouuuunc'))
    from public.jobs j
    where j.id = target
    on conflict (job_id) do update set v = excluded.v;
  else
    delete from public.job_search_text where job_id = target;
  end if;
end
$$;

-- Fired by both tables. It must never block a crawl or a classify run: text is cut
-- at 500 000 characters, a wait for another write ends after 2 seconds, and if
-- anything fails the write goes through and only this job's row may be out of date.
-- Its next change puts it right, or rebuild_job_search_text() below.
create or replace function public.job_search_text_sync()
returns trigger
language plpgsql
security definer
set search_path = ''
set lock_timeout = '2s'
as $$
begin
  if tg_table_name = 'jobs' then
    perform public.refresh_job_search_text(new.id);
  else
    if tg_op <> 'DELETE' then
      perform public.refresh_job_search_text(new.job_id);
    end if;
    if tg_op = 'DELETE' or (tg_op = 'UPDATE' and old.job_id <> new.job_id) then
      perform public.refresh_job_search_text(old.job_id);
    end if;
  end if;
  return null;
exception when others then
  return null;
end
$$;

-- Makes every row right again. Used once below, and by hand if a row was ever missed:
--   select public.rebuild_job_search_text();
-- Searches that run meanwhile keep reading the rows from before.
create or replace function public.rebuild_job_search_text()
returns void
language sql
security definer
set search_path = ''
as $$
  select pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('public.job_search_text', 0));
  delete from public.job_search_text s
  where not exists (
    select 1
    from public.public_jobs p
    join public.jobs j on j.id = p.id
    where p.id = s.job_id and j.description is not null
  );
  insert into public.job_search_text as s (job_id, v)
  select j.id, to_tsvector('simple', translate(replace(lower(left(j.description, 500000)), 'ß', 'ss'), 'áàäâãéèëêíìïîóòöôõúùüûñç', 'aaaaaeeeeiiiiooooouuuunc'))
  from public.public_jobs p
  join public.jobs j on j.id = p.id
  where j.description is not null
  on conflict (job_id) do update set v = excluded.v where s.v is distinct from excluded.v;
$$;

-- Nobody can call these three from the website.
revoke all on function public.refresh_job_search_text(bigint) from public, anon, authenticated;
revoke all on function public.job_search_text_sync() from public, anon, authenticated;
revoke all on function public.rebuild_job_search_text() from public, anon, authenticated;

create or replace trigger jobs_search_text_sync
  after update of description, closed_at, countries on public.jobs
  for each row
  when (
    old.description is distinct from new.description
    or old.closed_at is distinct from new.closed_at
    or old.countries is distinct from new.countries
  )
  execute function public.job_search_text_sync();

create or replace trigger job_extractions_search_text_sync
  after insert or delete on public.job_extractions
  for each row execute function public.job_search_text_sync();

create or replace trigger job_extractions_search_text_error
  after update of error, job_id on public.job_extractions
  for each row
  when (old.error is distinct from new.error or old.job_id <> new.job_id)
  execute function public.job_search_text_sync();

-- The triggers above hold back other writes to both tables until this migration
-- ends, so no change is missed. Rows are deleted, not truncated: a search that
-- starts just before the end would otherwise find an empty table.
select public.rebuild_job_search_text();

analyze public.job_search_text;
