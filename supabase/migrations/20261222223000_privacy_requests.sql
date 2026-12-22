-- Only the account API writes requests after verifying a signed-in user.
-- Keep pending requests through account deletion so the operator can follow up.
-- Remove a row once the request is resolved. No notes or tokens are collected.
create table public.privacy_requests (
  user_id uuid not null,
  request_type text not null check (request_type in ('contact', 'analytics_erasure')),
  reply_email text not null check (length(reply_email) between 3 and 320),
  requested_at timestamptz not null default now(),
  primary key (user_id, request_type)
);
alter table public.privacy_requests enable row level security;
revoke all on public.privacy_requests from public, anon, authenticated;
grant select, insert, delete on public.privacy_requests to service_role;
