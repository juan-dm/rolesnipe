-- Makes search_job_descriptions fast: the first version rebuilt every
-- description's search vector on each call (about 1 s, and the public key is
-- cut off at 3 s). Now each job's vector is stored once, in a table nobody
-- but the function can read, and kept current by a trigger on jobs.
--
-- job_search_text: one row per job with a description. `v` is the folded
-- (lower case, no accents) search vector, not the text: the description can't
-- be rebuilt from it in any useful way, and the table has no grants for the
-- public key anyway. Additive: no existing column, row or grant changes; the
-- trigger only fires when a description is written (crawler runs).

create table public.job_search_text (
  job_id bigint primary key references public.jobs (id) on delete cascade,
  v tsvector not null
);
create index job_search_text_v_idx on public.job_search_text using gin (v);

alter table public.job_search_text enable row level security;
revoke all on public.job_search_text from anon, authenticated;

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
    values (new.id, to_tsvector('simple', translate(lower(new.description), 'áàäâãéèëêíìïîóòöôõúùüûñçß', 'aaaaaeeeeiiiiooooouuuuncs')))
    on conflict (job_id) do update set v = excluded.v;
  end if;
  return new;
end
$$;

create trigger jobs_search_text_sync
  after insert or update of description on public.jobs
  for each row execute function public.job_search_text_sync();

insert into public.job_search_text (job_id, v)
select id, to_tsvector('simple', translate(lower(description), 'áàäâãéèëêíìïîóòöôõúùüûñçß', 'aaaaaeeeeiiiiooooouuuuncs'))
from public.jobs
where description is not null;

create or replace function public.search_job_descriptions(terms text[])
returns table (job_id bigint, term_idx int, score real)
language sql
stable
security definer
set search_path = ''
as $$
  select s.job_id, t.i::int, ts_rank_cd(s.v, t.q, 32)::real
  from (
    select
      u.i,
      websearch_to_tsquery(
        'simple',
        translate(lower(u.term), 'áàäâãéèëêíìïîóòöôõúùüûñçß', 'aaaaaeeeeiiiiooooouuuuncs')
      ) as q
    from unnest(terms) with ordinality as u(term, i)
    where u.i <= 8 and length(u.term) between 2 and 200
  ) t
  join public.job_search_text s on s.v @@ t.q
  join public.public_jobs p on p.id = s.job_id
$$;

revoke all on function public.search_job_descriptions(text[]) from public;
grant execute on function public.search_job_descriptions(text[]) to anon, authenticated;
