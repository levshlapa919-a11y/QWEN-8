-- YZITK CHATS Bridge inbox. Run in Supabase SQL Editor.
create table if not exists public.bridge_messages (
  id bigint generated always as identity primary key,
  owner_id uuid not null references auth.users(id) on delete cascade,
  platform text not null check (platform in ('telegram','max')),
  external_chat_id text not null,
  external_user_id text,
  sender_name text not null default 'Пользователь',
  text text not null,
  direction text not null check (direction in ('in','out')),
  external_message_id text not null,
  payload jsonb,
  created_at timestamptz not null default now(),
  unique(platform, external_message_id)
);
create index if not exists bridge_messages_owner_created_idx
  on public.bridge_messages(owner_id, created_at desc);
alter table public.bridge_messages enable row level security;
drop policy if exists "bridge owner reads own messages" on public.bridge_messages;
create policy "bridge owner reads own messages" on public.bridge_messages
  for select to authenticated using (auth.uid() = owner_id);
-- Writes are performed only by the server using the service-role key.
revoke insert, update, delete on public.bridge_messages from anon, authenticated;
grant select on public.bridge_messages to authenticated;

-- Reply target: MAX direct dialogs use user_id; group conversations use chat_id.
alter table public.bridge_messages add column if not exists external_chat_type text not null default 'chat' check (external_chat_type in ('chat','user'));
