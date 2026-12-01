-- YZITK chat collaboration events.
-- Applied to Supabase project zuxvcqdttptahwinlnpz on 2026-12-01.
create table if not exists public.chat_tool_events (
  id uuid primary key default gen_random_uuid(),
  chat_id uuid not null references public.chats(id) on delete cascade,
  created_by uuid not null references public.profiles(id) on delete cascade default auth.uid(),
  kind text not null check (kind in ('board_stroke','calendar_event','calendar_delete','location','watch_state','clipboard','reminder','bot_flow','voice_room')),
  payload jsonb not null default '{}'::jsonb check (pg_column_size(payload) <= 12000),
  created_at timestamptz not null default now(),
  expires_at timestamptz
);
create index if not exists chat_tool_events_chat_created_idx on public.chat_tool_events(chat_id, created_at desc);
create index if not exists chat_tool_events_expiry_idx on public.chat_tool_events(expires_at) where expires_at is not null;
alter table public.chat_tool_events enable row level security;
drop policy if exists "chat tools members read" on public.chat_tool_events;
create policy "chat tools members read" on public.chat_tool_events for select to authenticated using (public.is_member_of(chat_id));
drop policy if exists "chat tools members insert own" on public.chat_tool_events;
create policy "chat tools members insert own" on public.chat_tool_events for insert to authenticated with check (created_by = (select auth.uid()) and public.is_member_of(chat_id));
drop policy if exists "chat tools authors update own" on public.chat_tool_events;
create policy "chat tools authors update own" on public.chat_tool_events for update to authenticated using (created_by = (select auth.uid()) and public.is_member_of(chat_id)) with check (created_by = (select auth.uid()) and public.is_member_of(chat_id));
drop policy if exists "chat tools authors delete own" on public.chat_tool_events;
create policy "chat tools authors delete own" on public.chat_tool_events for delete to authenticated using (created_by = (select auth.uid()) and public.is_member_of(chat_id));
grant select, insert, update, delete on public.chat_tool_events to authenticated;
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'chat_tool_events') then
    alter publication supabase_realtime add table public.chat_tool_events;
  end if;
end $$;
