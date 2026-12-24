-- Following a company (docs/roadmap.md, B17): "tell me when this company opens
-- an internship". One row per person per company they follow, and nothing else:
-- no time and no reason. The weekly email (B18) will read it.
--
-- Rows go away when the person unfollows, and with the account or the company
-- (on delete cascade).
--
-- Only adds things: no existing table, row or grant changes. Same pattern as
-- 20261219200000_create_user_tables.sql: revoke everything, give signed-in
-- people only what they need, one policy per operation.

create table public.followed_companies (
  user_id uuid not null references auth.users (id) on delete cascade,
  company_id bigint not null references public.companies (id) on delete cascade,
  primary key (user_id, company_id)
);
-- The email asks "who follows this company", and the cascade from companies needs it too.
create index followed_companies_company_id_idx on public.followed_companies (company_id);
comment on table public.followed_companies is 'One row per company a signed-in person follows. Each person sees only their own.';

alter table public.followed_companies enable row level security;
alter table public.followed_companies force row level security;
revoke all on public.followed_companies from public, anon, authenticated;

-- No update: a follow is there or it isn't.
grant select, insert, delete on public.followed_companies to authenticated;
grant select on public.followed_companies to service_role;

create policy "Own follows: read" on public.followed_companies
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Own follows: create" on public.followed_companies
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Own follows: delete" on public.followed_companies
  for delete to authenticated using ((select auth.uid()) = user_id);
