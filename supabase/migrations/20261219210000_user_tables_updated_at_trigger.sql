-- Keeps updated_at honest: the database sets it on every update, so the app
-- (or a user writing straight through the API) can't leave it stale or fake it.
-- Additive: one function, two triggers. Code review of 20261219200000.
create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create trigger saved_jobs_set_updated_at
  before update on public.saved_jobs
  for each row execute function public.set_updated_at();
