-- YZITK Profile World data and username history
-- Applied to project zuxvcqdttptahwinlnpz; retained here as a reproducible schema note.
create table if not exists public.profile_world (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  data jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object'),
  updated_at timestamptz not null default now()
);
alter table public.profile_world enable row level security;
grant select, insert, update on public.profile_world to authenticated;
drop policy if exists profile_world_read_signed_in on public.profile_world;
create policy profile_world_read_signed_in on public.profile_world for select to authenticated using (true);
drop policy if exists profile_world_insert_owner on public.profile_world;
create policy profile_world_insert_owner on public.profile_world for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists profile_world_update_owner on public.profile_world;
create policy profile_world_update_owner on public.profile_world for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create table if not exists public.username_history (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  old_username text not null,
  new_username text not null,
  changed_at timestamptz not null default now()
);
create index if not exists username_history_user_changed_idx on public.username_history(user_id, changed_at desc);
alter table public.username_history enable row level security;
grant select on public.username_history to authenticated;
drop policy if exists username_history_read_signed_in on public.username_history;
create policy username_history_read_signed_in on public.username_history for select to authenticated using (true);

create or replace function public.yzitk_track_username_change()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.username is distinct from old.username then
    insert into public.username_history(user_id, old_username, new_username, changed_at)
    values (new.id, old.username, new.username, now());
  end if;
  return new;
end;
$$;
revoke all on function public.yzitk_track_username_change() from public, anon, authenticated;
drop trigger if exists yzitk_username_history_trigger on public.profiles;
create trigger yzitk_username_history_trigger after update of username on public.profiles
for each row execute function public.yzitk_track_username_change();