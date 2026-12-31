create table if not exists public.sessions (
  code text primary key,
  host_id text not null,
  name text not null default '',
  description text not null default '',
  date text not null default '',
  time text not null default '',
  venue text not null default '',
  status text not null default 'draft'
    check (status in ('draft', 'scheduled', 'live', 'paused', 'completed', 'cancelled')),
  turn_index integer not null default 0,
  categories jsonb not null default '[]'::jsonb,
  players jsonb not null default '[]'::jsonb,
  questions jsonb not null default '[]'::jsonb,
  round jsonb,
  history jsonb not null default '[]'::jsonb,
  invitations jsonb not null default '[]'::jsonb,
  stats jsonb not null default
    '{"revealed":0,"answered":0,"skipped":0,"invitesSent":0,"invitesAccepted":0}'::jsonb,
  scheduled_at timestamptz,
  created_at bigint not null default (extract(epoch from now()) * 1000)::bigint,
  started_at bigint,
  ended_at bigint,
  updated_at timestamptz not null default now()
);

create index if not exists sessions_status_idx on public.sessions (status);
create index if not exists sessions_created_at_idx on public.sessions (created_at desc);

alter table public.sessions enable row level security;

drop policy if exists "sessions_select_all" on public.sessions;
create policy "sessions_select_all" on public.sessions
  for select to public using (true);

drop policy if exists "sessions_insert_all" on public.sessions;
create policy "sessions_insert_all" on public.sessions
  for insert to public with check (true);

drop policy if exists "sessions_update_all" on public.sessions;
create policy "sessions_update_all" on public.sessions
  for update to public using (true) with check (true);

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'sessions'
  ) then
    alter publication supabase_realtime add table public.sessions;
  end if;
end $$;
