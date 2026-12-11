-- Run once in a NEW Supabase project, in SQL Editor.
create table if not exists public.messages (
  id bigint generated always as identity primary key,
  name text not null default '' check (char_length(name) <= 80),
  message text not null check (char_length(message) between 1 and 1200 and length(trim(message)) > 0),
  created_at timestamptz not null default now()
);
alter table public.messages enable row level security;
revoke all on table public.messages from public, anon, authenticated;
grant select, insert on table public.messages to service_role;
grant usage, select on sequence public.messages_id_seq to service_role;
