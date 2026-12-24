-- Counting regular users: a signed-in person who used the site in two of the
-- last four weeks (docs/roadmap.md, A30). `npm run metrics` prints the number.
--
-- One row per person per week, and nothing else: no time of day, no page, no
-- device. A second visit in the same week changes nothing.
--
-- Rows go away in two ways: with the account (on delete cascade), and by
-- themselves after 12 weeks (delete_old_active_weeks, called every hour by
-- app/api/classify, so it doesn't depend on anybody visiting).
--
-- Only adds things: no existing table, row or grant changes.

create table public.active_weeks (
  user_id uuid not null references auth.users (id) on delete cascade,
  week date not null check (extract(isodow from week) = 1), -- the Monday, UTC
  primary key (user_id, week)
);
create index active_weeks_week on public.active_weeks (week);
comment on table public.active_weeks is 'One row per signed-in person per week they used the site. Kept 12 weeks. Read only by the server key, to count people.';

-- Nobody reads or writes the table from the website, not even their own rows.
alter table public.active_weeks enable row level security;
revoke all on public.active_weeks from public, anon, authenticated;
grant select on public.active_weeks to service_role;

-- The website calls this when a signed-in person opens it. The person comes from
-- their sign-in and the week from the database's clock, so the caller can't
-- choose either, and gets no answer back.
create function public.mark_active_week()
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.active_weeks (user_id, week)
  select auth.uid(), date_trunc('week', now() at time zone 'utc')::date
  where auth.uid() is not null
  on conflict do nothing
$$;
revoke all on function public.mark_active_week() from public, anon;
grant execute on function public.mark_active_week() to authenticated;

-- Keeps this week and the 11 before it, so no row gets to be 12 weeks old.
create function public.delete_old_active_weeks()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.active_weeks
  where week <= date_trunc('week', now() at time zone 'utc')::date - 84
$$;
revoke all on function public.delete_old_active_weeks() from public, anon, authenticated;
grant execute on function public.delete_old_active_weeks() to service_role;
