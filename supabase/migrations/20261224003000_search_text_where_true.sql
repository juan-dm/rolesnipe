-- Repairs 20261224001500_search_text_shown_jobs_only.sql: the search index stopped
-- taking in changes made by the website's own jobs.
--
-- Why: Supabase loads `safeupdate` for every request that comes through its API. It
-- refuses a DELETE without a WHERE, also inside our functions. The trigger clears its
-- list of missed jobs with such a DELETE, so each crawl or classify run failed there,
-- and all its jobs went on the list instead of into the index (97 jobs on 24 Dec 2026).
-- Migrations don't go through the API, so applying the first file showed no error.
--
-- What changes: `where true` in the two DELETEs, nothing else in either function.
-- Then the index is made right again, which also empties the list. That only touches
-- job_search_text and job_search_text_missed. No row in `jobs`, `job_extractions` or
-- any user table changes, and no grant does.
--
-- The date in the file name puts it before 20261224010000_active_weeks.sql (#19).

create or replace function public.job_search_text_sync()
returns trigger
language plpgsql
security definer
set search_path = ''
set lock_timeout = '2s'
as $$
declare
  changed bigint[];
  target bigint;
begin
  if tg_table_name = 'jobs' then
    changed := array[new.id];
  elsif tg_op = 'INSERT' then
    changed := array[new.job_id];
  elsif tg_op = 'DELETE' then
    changed := array[old.job_id];
  elsif old.job_id = new.job_id then
    changed := array[new.job_id];
  else
    changed := array[new.job_id, old.job_id];
  end if;

  if pg_catalog.current_setting('job_search_text.busy', true) = 'on' then
    insert into public.job_search_text_missed select unnest(changed);
    return null;
  end if;

  begin
    foreach target in array changed loop
      perform public.refresh_job_search_text(target);
    end loop;
    for target in delete from public.job_search_text_missed where true returning job_id loop
      begin
        perform public.refresh_job_search_text(target);
      exception when others then
        null; -- Tried twice. Left out, so one bad job can't hold up the rest.
      end;
    end loop;
  exception when others then
    -- Only for the rest of this transaction.
    perform pg_catalog.set_config('job_search_text.busy', 'on', true);
    insert into public.job_search_text_missed select unnest(changed);
  end;
  return null;
exception when others then
  return null;
end
$$;

create or replace function public.rebuild_job_search_text()
returns void
language sql
security definer
set search_path = ''
as $$
  select pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('public.job_search_text', 0));
  delete from public.job_search_text_missed where true;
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

select public.rebuild_job_search_text();

analyze public.job_search_text;
