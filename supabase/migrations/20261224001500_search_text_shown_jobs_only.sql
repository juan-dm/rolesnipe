-- The description search keeps only the jobs the site shows.
--
-- Why: job_search_text held a search vector for every job with a description
-- (5,031 on 24 Dec 2026), while public_jobs lists 319. A common word such as
-- "data" made the search open thousands of stored vectors, the site threw most
-- of them away, and now and then that took longer than the function's 2 s limit.
--
-- After this:
--  * a job has a row here exactly while it is in public_jobs (open, in our five
--    countries, with a usable answer) and has a description;
--  * the row is brought up to date when one of those things changes: on `jobs`
--    the description, closed_at or countries; on `job_extractions` a new or
--    removed answer, or its error. A new job has no answer yet, so inserting
--    jobs needs no trigger any more, and the crawler does less work per job.
--
-- Not changed: search_job_descriptions (it already returned only jobs in
-- public_jobs, so its answers stay the same), any grant, and any row in `jobs`
-- or `job_extractions`. The rows removed here are copies made from
-- jobs.description and can be made again. The site's code needs no change, so
-- it works the same before and after.

-- Fired by both tables. As before it can never block a crawl or a classify run:
-- text is cut at 500 000 characters, and if anything fails the write goes
-- through and only this job's search row may be out of date.
create or replace function public.job_search_text_sync()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  target bigint;
begin
  if tg_table_name = 'jobs' then
    target := new.id;
  elsif tg_op = 'DELETE' then
    target := old.job_id;
  else
    target := new.job_id;
  end if;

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
  return null;
exception when others then
  return null;
end
$$;

revoke all on function public.job_search_text_sync() from public, anon, authenticated;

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
  after update of error on public.job_extractions
  for each row
  when (old.error is distinct from new.error)
  execute function public.job_search_text_sync();

-- Empty and fill again rather than delete the extra rows: that gives the space
-- back at once and leaves a small, tidy index. The triggers above are already
-- in place, so a change made meanwhile isn't lost.
truncate public.job_search_text;

insert into public.job_search_text (job_id, v)
select j.id, to_tsvector('simple', translate(replace(lower(left(j.description, 500000)), 'ß', 'ss'), 'áàäâãéèëêíìïîóòöôõúùüûñç', 'aaaaaeeeeiiiiooooouuuunc'))
from public.public_jobs p
join public.jobs j on j.id = p.id
where j.description is not null
on conflict (job_id) do update set v = excluded.v;

analyze public.job_search_text;
