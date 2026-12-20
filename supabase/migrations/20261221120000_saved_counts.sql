-- "N people saved this" on job lists. NOT APPLIED YET: applying it makes counts
-- publicly readable, so Juan decides first (docs/status.md, "Before going public").
--
-- saved_jobs is private (row level security: each user sees only their own
-- rows), so the public key can't count rows. This function is the one narrow
-- door: it runs with the table owner's rights but returns only
--   (job_id, number of people)
-- and only for jobs that at least 3 people saved. A smaller number is never
-- returned, so the count can't point at one person. No user ids, no titles,
-- no notes leave the database. Additive: no table or existing grant changes.

create or replace function public.saved_counts(job_ids bigint[])
returns table (job_id bigint, people bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select s.job_id, count(*)::bigint as people
  from public.saved_jobs s
  where s.job_id = any (job_ids)
    and cardinality(job_ids) <= 200     -- a page of results, not a way to scan the table
  group by s.job_id
  having count(*) >= 3
$$;

revoke all on function public.saved_counts(bigint[]) from public;
grant execute on function public.saved_counts(bigint[]) to anon, authenticated;
