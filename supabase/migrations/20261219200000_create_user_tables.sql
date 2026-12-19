-- Step 7: user accounts. Two new tables, each row owned by one signed-in user.
-- Juan approved these production tables (19 Dec) on one condition: row level
-- security keeps each user's rows visible only to that user. docs/decisions.md,
-- "Step 7: plan and the choices it rests on". Additive: no existing table or
-- grant changes.
--
-- Pattern (same as 20261219180000_lock_down_public_grants.sql): revoke
-- everything, grant `authenticated` only what it needs, one policy per
-- operation. `anon` (signed out) gets nothing. The secret key skips RLS and is
-- used only to delete an account (app/api/account/delete/route.ts).

-- ---------------------------------------------------------------- profiles
create table public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  grad_year smallint check (grad_year between 2020 and 2040),
  languages text[] not null default '{}'
    check (languages <@ array['en', 'de', 'fr', 'es', 'nl']::text[]),
  countries text[] not null default '{}'
    check (countries <@ array['GB', 'ES', 'DE', 'FR', 'NL']::text[]),
  role_families text[] not null default '{}'
    check (role_families <@ array['swe', 'ai', 'data', 'product', 'fde_solutions', 'growth_gtm', 'other']::text[]),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ------------------------------------------------------------- saved_jobs
-- A saved job and its application status in one table: a saved job is an
-- application at an earlier stage. title, company_name and apply_url are a
-- snapshot taken at save time, because public_jobs drops closed jobs.
create table public.saved_jobs (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  job_id bigint references public.jobs (id) on delete set null,
  title text not null check (char_length(title) between 1 and 300),
  company_name text not null check (char_length(company_name) between 1 and 200),
  apply_url text not null check (apply_url ~* '^https?://' and char_length(apply_url) <= 2000),
  status text not null default 'saved'
    check (status in ('saved', 'applied', 'interview', 'offer', 'rejected')),
  applied_on date,
  notes text not null default '' check (char_length(notes) <= 2000),
  saved_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, job_id)
);
-- Every query and every RLS check filters on user_id.
create index saved_jobs_user_id_idx on public.saved_jobs (user_id);
create index saved_jobs_job_id_idx on public.saved_jobs (job_id);

-- ------------------------------------------------------------------ RLS
alter table public.profiles enable row level security;
alter table public.profiles force row level security;
alter table public.saved_jobs enable row level security;
alter table public.saved_jobs force row level security;

revoke all on public.profiles from anon, authenticated;
revoke all on public.saved_jobs from anon, authenticated;

-- Column-limited writes: user_id (and saved_jobs.job_id after insert) can't be rewritten.
grant select, delete on public.profiles to authenticated;
grant insert (user_id, grad_year, languages, countries, role_families) on public.profiles to authenticated;
grant update (grad_year, languages, countries, role_families, updated_at) on public.profiles to authenticated;

grant select, delete on public.saved_jobs to authenticated;
grant insert (user_id, job_id, title, company_name, apply_url, status, applied_on, notes) on public.saved_jobs to authenticated;
grant update (status, applied_on, notes, updated_at) on public.saved_jobs to authenticated;
-- saved_jobs.id is generated, so inserting needs the sequence only through the identity default (no grant needed).

create policy "Own profile: read" on public.profiles
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Own profile: create" on public.profiles
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Own profile: change" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Own profile: delete" on public.profiles
  for delete to authenticated using ((select auth.uid()) = user_id);

create policy "Own saved jobs: read" on public.saved_jobs
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Own saved jobs: create" on public.saved_jobs
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Own saved jobs: change" on public.saved_jobs
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Own saved jobs: delete" on public.saved_jobs
  for delete to authenticated using ((select auth.uid()) = user_id);
