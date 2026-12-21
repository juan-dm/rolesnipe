-- NOT APPLIED YET: Juan declined it when offered (21 Dec); production still runs the
-- versions from 20261221153953/20261221154047. lib/public/description-scores.ts reads
-- both answer shapes, so applying this later needs no code change.
--
-- Review fixes for the description search (20261221153953, 20261221154047).
--  * The trigger can never block a crawl: text is cut at 500 000 characters
--    (to_tsvector refuses text over about 1 MB) and any indexing error is
--    swallowed (the job then simply isn't searchable by description).
--  * ß is folded to "ss" (as lib/public/search-rank.ts fold() does), not "s"; vectors already
--    stored from descriptions with ß are rebuilt at the end.
--  * The trigger function is not callable by the public key.
--  * search_job_descriptions returns ONE row per job (term numbers and scores as
--    two arrays), not one per job and term: the API cuts answers at 1000 rows
--    and a common word could have gone past that, silently dropping matches.
--    It also stops itself after 2 s, before the public key's 3 s cut-off.
-- Still returns only ids and scores. No existing row or table changes.

create or replace function public.job_search_text_sync()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.description is null then
    delete from public.job_search_text where job_id = new.id;
  else
    insert into public.job_search_text (job_id, v)
    values (new.id, to_tsvector('simple', translate(replace(lower(left(new.description, 500000)), 'ß', 'ss'), 'áàäâãéèëêíìïîóòöôõúùüûñç', 'aaaaaeeeeiiiiooooouuuunc')))
    on conflict (job_id) do update set v = excluded.v;
  end if;
  return new;
exception when others then
  return new;
end
$$;

revoke all on function public.job_search_text_sync() from public, anon, authenticated;

drop function public.search_job_descriptions(text[]);

create function public.search_job_descriptions(terms text[])
returns table (job_id bigint, term_idx int[], score real[])
language sql
stable
security definer
set search_path = ''
set statement_timeout = '2s'
as $$
  select s.job_id, array_agg(t.i::int order by t.i), array_agg(ts_rank_cd(s.v, t.q, 32)::real order by t.i)
  from (
    select
      u.i,
      websearch_to_tsquery(
        'simple',
        translate(replace(lower(u.term), 'ß', 'ss'), 'áàäâãéèëêíìïîóòöôõúùüûñç', 'aaaaaeeeeiiiiooooouuuunc')
      ) as q
    from unnest(terms) with ordinality as u(term, i)
    where u.i <= 8 and length(u.term) between 2 and 200
  ) t
  join public.job_search_text s on s.v @@ t.q
  join public.public_jobs p on p.id = s.job_id
  group by s.job_id
$$;

revoke all on function public.search_job_descriptions(text[]) from public;
grant execute on function public.search_job_descriptions(text[]) to anon, authenticated;

-- Rebuild the vectors of descriptions that contain ß (they were folded to "s").
insert into public.job_search_text (job_id, v)
select id, to_tsvector('simple', translate(replace(lower(left(description, 500000)), 'ß', 'ss'), 'áàäâãéèëêíìïîóòöôõúùüûñç', 'aaaaaeeeeiiiiooooouuuunc'))
from public.jobs
where description like '%ß%'
on conflict (job_id) do update set v = excluded.v;
