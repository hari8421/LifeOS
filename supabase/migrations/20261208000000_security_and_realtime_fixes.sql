-- ---------------------------------------------------------------------------
-- Membership security and realtime reliability fixes
-- ---------------------------------------------------------------------------

-- An admin may manage members, but must never be able to move the owner row to
-- another account, another group, or back to an invited state.
create or replace function public.protect_group_owner_update()
returns trigger
language plpgsql
as $$
begin
  if old.role = 'owner' and (
    new.role <> 'owner'
    or new.user_id is distinct from old.user_id
    or new.group_id is distinct from old.group_id
    or new.status is distinct from old.status
  ) then
    raise exception 'The group owner cannot be replaced, moved, demoted or deactivated';
  end if;
  return new;
end;
$$;

-- Enforce the personal-space invariant for direct writes and security-definer
-- RPCs alike. A personal group may contain only its active owner.
create or replace function public.protect_personal_group_membership()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_is_personal boolean;
  v_owner_id uuid;
begin
  select is_personal, owner_id
  into v_is_personal, v_owner_id
  from public.groups
  where id = new.group_id;

  if v_is_personal and (
    new.role <> 'owner'
    or new.status <> 'active'
    or new.user_id is distinct from v_owner_id
  ) then
    raise exception 'Personal spaces stay private';
  end if;

  return new;
end;
$$;

drop trigger if exists protect_personal_group_membership on public.group_members;
create trigger protect_personal_group_membership
  before insert or update on public.group_members
  for each row execute function public.protect_personal_group_membership();

drop policy if exists "members: admins invite" on public.group_members;
create policy "members: admins invite"
  on public.group_members for insert to authenticated
  with check (
    public.is_group_admin(group_id)
    and role <> 'owner'
    and not exists (
      select 1 from public.groups where id = group_id and is_personal
    )
  );

drop policy if exists "members: admins update" on public.group_members;
create policy "members: admins update"
  on public.group_members for update to authenticated
  using (public.is_group_admin(group_id))
  with check (
    public.is_group_admin(group_id)
    and not exists (
      select 1 from public.groups where id = group_id and is_personal
    )
  );

-- Return a useful error from the invite RPC instead of relying only on RLS.
create or replace function public.invite_member(
  p_group_id uuid,
  p_email text,
  p_role public.group_role default 'member'
)
returns public.group_members
language plpgsql security definer
set search_path = public
as $$
declare
  v_email text;
  v_profile_id uuid;
  v_row public.group_members;
begin
  if not public.is_group_admin(p_group_id) then
    raise exception 'Only group admins can invite people';
  end if;
  if exists (select 1 from public.groups where id = p_group_id and is_personal) then
    raise exception 'Personal spaces stay private';
  end if;
  if p_role = 'owner' then
    raise exception 'A group can only have one owner';
  end if;

  v_email := lower(trim(coalesce(p_email, '')));
  if v_email = '' or position('@' in v_email) = 0 then
    raise exception 'A valid email is required';
  end if;

  select id into v_profile_id from public.profiles where lower(email) = v_email limit 1;

  insert into public.group_members (group_id, user_id, email, role, status, invited_by, joined_at)
  values (
    p_group_id,
    v_profile_id,
    v_email,
    p_role,
    case when v_profile_id is null then 'invited' else 'active' end::public.member_status,
    auth.uid(),
    case when v_profile_id is null then null else now() end
  )
  on conflict do nothing;

  select * into v_row
  from public.group_members
  where group_id = p_group_id and lower(email) = v_email;

  if v_row.id is null then
    raise exception 'Could not create invitation';
  end if;

  if v_row.status = 'active' and v_row.role = 'owner' then
    raise exception 'That person is the group owner';
  end if;

  update public.group_members
  set role = p_role,
      user_id = coalesce(user_id, v_profile_id),
      status = case when v_profile_id is null then 'invited' else 'active' end::public.member_status,
      joined_at = case when v_profile_id is null then joined_at else coalesce(joined_at, now()) end
  where id = v_row.id
  returning * into v_row;

  return v_row;
end;
$$;

-- Normal signups still activate all invitations addressed to their verified
-- email. Manual provisioning is different: it must activate only the space the
-- admin selected, never unrelated pending invitations for the same address.
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer
set search_path = public
as $$
declare
  v_name text;
  v_group_id uuid;
begin
  v_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    split_part(coalesce(new.email, 'friend'), '@', 1)
  );

  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    coalesce(new.email, ''),
    v_name,
    nullif(new.raw_user_meta_data ->> 'avatar_url', '')
  )
  on conflict (id) do update
    set email = excluded.email,
        updated_at = now();

  if coalesce(current_setting('lifeos.manual_provision', true), '') <> 'on' then
    update public.group_members
    set user_id = new.id,
        status = 'active',
        joined_at = coalesce(joined_at, now())
    where lower(email) = lower(coalesce(new.email, ''))
      and status = 'invited'
      and user_id is null
      and not exists (
        select 1 from public.groups g
        where g.id = group_members.group_id and g.is_personal
      );
  end if;

  insert into public.groups (name, emoji, color, is_personal, owner_id)
  values ('Personal', '🌿', 'sage', true, new.id)
  returning id into v_group_id;

  insert into public.group_members (group_id, user_id, email, role, status, joined_at)
  values (v_group_id, new.id, coalesce(new.email, ''), 'owner', 'active', now())
  on conflict do nothing;

  return new;
end;
$$;

-- Keep the existing manual-onboarding implementation, but wrap it in a
-- transaction-local flag read by handle_new_user(). Direct access to the
-- unscoped implementation is revoked.
alter function public.add_group_member_manual(
  uuid, text, text, text, text, public.group_role
) rename to add_group_member_manual_unscoped;

revoke all on function public.add_group_member_manual_unscoped(
  uuid, text, text, text, text, public.group_role
) from public, anon, authenticated;

create function public.add_group_member_manual(
  p_group_id uuid,
  p_full_name text,
  p_email text,
  p_phone text,
  p_temp_password text,
  p_role public.group_role default 'member'
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  perform set_config('lifeos.manual_provision', 'on', true);
  return public.add_group_member_manual_unscoped(
    p_group_id, p_full_name, p_email, p_phone, p_temp_password, p_role
  );
end;
$$;

revoke all on function public.add_group_member_manual(
  uuid, text, text, text, text, public.group_role
) from public, anon, authenticated;
grant execute on function public.add_group_member_manual(
  uuid, text, text, text, text, public.group_role
) to authenticated;

-- Filtered DELETE events need the old row's non-primary-key columns.
alter table public.groups replica identity full;
alter table public.group_members replica identity full;
alter table public.profiles replica identity full;
alter table public.shopping_lists replica identity full;
alter table public.shopping_items replica identity full;
alter table public.meal_templates replica identity full;
alter table public.meal_plans replica identity full;
alter table public.transactions replica identity full;
alter table public.transaction_splits replica identity full;
alter table public.budgets replica identity full;
alter table public.events replica identity full;
alter table public.event_checklist_items replica identity full;

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
    and not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'profiles'
    ) then
    alter publication supabase_realtime add table public.profiles;
  end if;
end $$;
