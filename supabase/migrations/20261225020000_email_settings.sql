-- The weekly email's switch (docs/roadmap.md, B2). One row per person who has
-- ever turned it on or off: is it on, since when, when the last one went out,
-- and a random code for the "stop" link in the email. Off unless they turn it on.
--
-- The person can only read and change the switch itself. The database sets the
-- dates and the code, so nobody can choose them. Rows go away with the account.
--
-- Only adds things: no existing table, row or grant changes. Same pattern as
-- 20261219200000_create_user_tables.sql.

create table public.email_settings (
  user_id uuid primary key references auth.users (id) on delete cascade,
  weekly boolean not null default false,
  weekly_since timestamptz,
  last_sent_at timestamptz,
  stop_code uuid not null default gen_random_uuid() unique
);
comment on table public.email_settings is 'The weekly email: on or off for each person, since when, last sent, and the code in its stop link.';

-- "Since when" follows the switch: set when it goes on, emptied when it goes off.
create function public.email_settings_since()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not new.weekly then
    new.weekly_since := null;
  elsif tg_op = 'INSERT' or not old.weekly then
    new.weekly_since := now();
  end if;
  return new;
end
$$;
revoke all on function public.email_settings_since() from public, anon, authenticated;
create trigger email_settings_since
  before insert or update of weekly on public.email_settings
  for each row execute function public.email_settings_since();

alter table public.email_settings enable row level security;
alter table public.email_settings force row level security;
revoke all on public.email_settings from public, anon, authenticated;

grant select (user_id, weekly), insert (user_id, weekly), update (weekly) on public.email_settings to authenticated;
-- The server reads who wants it, writes when it went out, and turns it off from the stop link.
grant select, update on public.email_settings to service_role;

create policy "Own email settings: read" on public.email_settings
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Own email settings: create" on public.email_settings
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Own email settings: change" on public.email_settings
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
