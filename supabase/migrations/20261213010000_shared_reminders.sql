-- ---------------------------------------------------------------------------
-- Shared reminders
--
-- A reminder belongs to a space and is visible to every active member. Each
-- member's app mirrors the upcoming reminders into OS-level local
-- notifications, so they still fire when the app is closed or the device has
-- restarted. This is not a push service: a device that has never opened the app
-- since the reminder was created will not have it scheduled yet.
-- ---------------------------------------------------------------------------

create table if not exists public.reminders (
  id           uuid primary key default gen_random_uuid(),
  group_id     uuid not null references public.groups (id) on delete cascade,
  title        text not null check (char_length(title) between 1 and 160),
  body         text not null default '',
  scheduled_at timestamptz not null,
  created_by   uuid not null references public.profiles (id) on delete cascade,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index if not exists reminders_group_time_idx
  on public.reminders (group_id, scheduled_at);

-- Earlier drafts limited the body length; notifications may include a long
-- checklist, so keep the column open and only cap the title.
alter table public.reminders drop constraint if exists reminders_body_check;

drop trigger if exists set_updated_at on public.reminders;
create trigger set_updated_at
  before update on public.reminders
  for each row execute function public.set_updated_at();

alter table public.reminders enable row level security;

drop policy if exists "reminders: members read" on public.reminders;
create policy "reminders: members read"
  on public.reminders for select to authenticated
  using (public.is_group_member(group_id));

drop policy if exists "reminders: members create" on public.reminders;
create policy "reminders: members create"
  on public.reminders for insert to authenticated
  with check (public.is_group_member(group_id) and created_by = auth.uid());

drop policy if exists "reminders: members update" on public.reminders;
create policy "reminders: members update"
  on public.reminders for update to authenticated
  using (public.is_group_member(group_id))
  with check (public.is_group_member(group_id));

drop policy if exists "reminders: members delete" on public.reminders;
create policy "reminders: members delete"
  on public.reminders for delete to authenticated
  using (public.is_group_member(group_id));

-- Realtime needs the whole old row to route filtered DELETE events.
alter table public.reminders replica identity full;

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
    and not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'reminders'
    ) then
    alter publication supabase_realtime add table public.reminders;
  end if;
end $$;

-- Make the new table available through PostgREST immediately.
notify pgrst, 'reload schema';
