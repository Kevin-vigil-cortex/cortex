-- Cortex — progress sync table + security
-- Run in your Supabase project: SQL Editor -> New query -> paste -> Run. It is safe to run
-- again, and it runs as one transaction, so a table is never left half-protected partway.
begin;

create table if not exists public.progress (
  user_id    uuid primary key references auth.users on delete cascade,
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- Row Level Security: every signed-in account can only read/write its OWN row.
alter table public.progress enable row level security;

drop policy if exists "own row select" on public.progress;
create policy "own row select" on public.progress
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "own row insert" on public.progress;
create policy "own row insert" on public.progress
  for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "own row update" on public.progress;
create policy "own row update" on public.progress
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- One account's document is what a browser can hold for the site, re-encoded as JSON: a few
-- megabytes at most (the portable backup format stops at 16 MB too). The cap keeps a throwaway
-- account from being used to fill the database. A write over the cap fails and the app reports
-- a sync error; nothing already saved is touched.
alter table public.progress drop constraint if exists progress_data_size;
alter table public.progress
  add constraint progress_data_size check (octet_length(data::text) <= 16777216);

-- Reviewer preview access: which closed courses a signed-in reviewer may open on the site.
-- Keyed by lowercase email so a grant can exist before the reviewer's first sign-in.
-- Readable only by the account whose JWT email matches; there are deliberately no insert,
-- update or delete policies, so grants are made in the SQL Editor (see README).
create table if not exists public.preview_access (
  email      text primary key check (email = lower(email)),
  courses    text[] not null default '{}',
  note       text,
  granted_at timestamptz not null default now()
);

alter table public.preview_access enable row level security;

drop policy if exists "own email select" on public.preview_access;
create policy "own email select" on public.preview_access
  for select to authenticated using (email = lower(auth.jwt() ->> 'email'));

-- Table privileges. A new table in Supabase starts with every privilege granted to both API
-- roles, which leaves row-level security as the only thing between a visitor and the rows.
-- Take the privileges away as well, so one mistaken policy cannot open a table: a visitor who
-- is not signed in (anon) gets nothing, and a signed-in account gets exactly what the app
-- uses (auth-progress.js reads, inserts and updates its own row; auth.js reads its own grant).
revoke all on table public.progress from anon, authenticated;
revoke all on table public.preview_access from anon, authenticated;
grant select, insert, update on table public.progress to authenticated;
grant select on table public.preview_access to authenticated;

commit;
