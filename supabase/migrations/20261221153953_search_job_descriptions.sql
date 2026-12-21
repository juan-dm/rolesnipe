-- Search can look inside job descriptions without ever showing them.
--
-- jobs.description stays unreadable for the public key (column grants, see
-- 20261216190000_create_jobs.sql). This function is the one narrow door: it
-- runs with the owner's rights, reads the descriptions, and returns only
--   (job_id, term_idx, score)
-- where score is 0..1: how well the description fits one search term. No
-- text, no snippet and no position leaves the database. Only jobs in the
-- public_jobs view (open, in our five countries, with a usable answer) are
-- searched. Up to 8 terms of at most 200 characters, so one call stays small.
-- Each term is a websearch-style string: words, "quoted phrases", and "or".
-- Letters are lower-cased and accents folded (translate) on both sides, so
-- "prácticas" and "practicas" meet.
--
-- Known limit: a score above 0 tells the caller the description contains the
-- word. That is the point of search, and the text is public on each company's
-- own posting, but it is why the function only answers per job, never lists
-- text. Additive: no table or existing grant changes.

create or replace function public.search_job_descriptions(terms text[])
returns table (job_id bigint, term_idx int, score real)
language sql
stable
security definer
set search_path = ''
as $$
  with t as (
    select
      u.i,
      websearch_to_tsquery(
        'simple',
        translate(lower(u.term), 'áàäâãéèëêíìïîóòöôõúùüûñçß', 'aaaaaeeeeiiiiooooouuuuncs')
      ) as q
    from unnest(terms) with ordinality as u(term, i)
    where u.i <= 8 and length(u.term) between 2 and 200
  ),
  d as (
    select
      p.id,
      to_tsvector(
        'simple',
        translate(lower(j.description), 'áàäâãéèëêíìïîóòöôõúùüûñçß', 'aaaaaeeeeiiiiooooouuuuncs')
      ) as v
    from public.public_jobs p
    join public.jobs j on j.id = p.id
    where j.description is not null
  )
  select d.id, t.i::int, ts_rank_cd(d.v, t.q, 32)::real
  from d
  cross join t
  where d.v @@ t.q
$$;

revoke all on function public.search_job_descriptions(text[]) from public;
grant execute on function public.search_job_descriptions(text[]) to anon, authenticated;
