-- ---------------------------------------------------------------------------
-- Manual member onboarding
--
-- Invites depend on transactional email. When that is unavailable, a space
-- admin can create a confirmed account directly with a temporary password and
-- share the credentials with the person out of band.
-- ---------------------------------------------------------------------------

alter table public.profiles
  add column if not exists phone text,
  add column if not exists must_change_password boolean not null default false;

-- Keep the member directory view in sync with the new contact field.
create or replace view public.group_member_directory
with (security_invoker = true)
as
select
  gm.id,
  gm.group_id,
  gm.user_id,
  gm.email,
  gm.role,
  gm.status,
  gm.invite_token,
  p.full_name,
  p.avatar_url,
  p.phone
from public.group_members gm
left join public.profiles p on p.id = gm.user_id;

grant select on public.group_member_directory to authenticated;

-- ---------------------------------------------------------------------------
-- add_group_member_manual
--
-- Creates a confirmed auth account (bypassing the email provider), seeds the
-- profile through handle_new_user(), and attaches the person to the group.
-- The temporary password is hashed immediately and only echoed back to the
-- caller so they can share it once.
-- ---------------------------------------------------------------------------
create or replace function public.add_group_member_manual(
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
declare
  v_name text := trim(coalesce(p_full_name, ''));
  v_email text := lower(trim(coalesce(p_email, '')));
  v_phone text := nullif(trim(coalesce(p_phone, '')), '');
  v_is_personal boolean;
  v_user_id uuid;
  v_member public.group_members;
  v_existing boolean := false;
  v_created boolean := false;
  v_profile_name text;
begin
  if not public.is_group_admin(p_group_id) then
    raise exception 'Only space admins can add people';
  end if;

  if p_role = 'owner' then
    raise exception 'A space can only have one owner';
  end if;

  select is_personal into v_is_personal
  from public.groups
  where id = p_group_id;

  if v_is_personal is null then
    raise exception 'That space does not exist';
  end if;
  if v_is_personal then
    raise exception 'Personal spaces stay private';
  end if;

  if char_length(v_name) < 1 or char_length(v_name) > 80 then
    raise exception 'A name between 1 and 80 characters is required';
  end if;

  if v_email !~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$' then
    raise exception 'A valid email address is required';
  end if;

  if v_phone is not null and char_length(v_phone) > 32 then
    raise exception 'That mobile number is too long';
  end if;

  if char_length(coalesce(p_temp_password, '')) < 8 then
    raise exception 'The temporary password must be at least 8 characters';
  end if;
  if char_length(p_temp_password) > 72 then
    raise exception 'The temporary password must be 72 characters or fewer';
  end if;

  -- Reuse an existing account without touching its password. This avoids an
  -- admin being able to take over an account that already belongs to someone.
  select id into v_user_id
  from auth.users
  where lower(email) = v_email
  limit 1;

  if v_user_id is not null then
    v_existing := true;

    select full_name into v_profile_name
    from public.profiles
    where id = v_user_id;

    insert into public.profiles (id, email, full_name, phone)
    values (v_user_id, v_email, coalesce(nullif(trim(v_profile_name), ''), v_name), v_phone)
    on conflict (id) do nothing;

    if v_phone is not null then
      update public.profiles
      set phone = coalesce(phone, v_phone),
          updated_at = now()
      where id = v_user_id;
    end if;

    select * into v_member
    from public.group_members
    where group_id = p_group_id
      and (user_id = v_user_id or lower(email) = v_email)
    limit 1;

    if v_member.id is not null and v_member.status = 'active' then
      raise exception 'That person is already in this space';
    end if;
  else
    v_user_id := gen_random_uuid();
    v_created := true;

    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password,
      email_confirmed_at, created_at, updated_at,
      raw_app_meta_data, raw_user_meta_data,
      confirmation_token, recovery_token, email_change_token_new, email_change
    ) values (
      '00000000-0000-0000-0000-000000000000',
      v_user_id,
      'authenticated',
      'authenticated',
      v_email,
      crypt(p_temp_password, gen_salt('bf')),
      now(), now(), now(),
      jsonb_build_object('provider', 'email', 'providers', jsonb_build_array('email')),
      jsonb_build_object('full_name', v_name, 'phone', v_phone),
      '', '', '', ''
    );

    insert into auth.identities (
      provider_id, user_id, identity_data, provider,
      last_sign_in_at, created_at, updated_at
    ) values (
      v_user_id::text,
      v_user_id,
      jsonb_build_object(
        'sub', v_user_id::text,
        'email', v_email,
        'email_verified', true,
        'full_name', v_name
      ),
      'email',
      now(), now(), now()
    );

    -- handle_new_user() has created the profile and Personal space by now.
    update public.profiles
    set phone = v_phone,
        must_change_password = true,
        updated_at = now()
    where id = v_user_id;
  end if;

  -- A pending invite for this email may have been auto-activated by the
  -- handle_new_user() trigger, so update it rather than inserting a duplicate.
  select * into v_member
  from public.group_members
  where group_id = p_group_id
    and (user_id = v_user_id or lower(email) = v_email)
  limit 1;

  if v_member.id is not null then
    update public.group_members
    set user_id = v_user_id,
        role = p_role,
        status = 'active',
        joined_at = coalesce(joined_at, now())
    where id = v_member.id
    returning * into v_member;
  else
    insert into public.group_members (
      group_id, user_id, email, role, status, invited_by, joined_at
    ) values (
      p_group_id, v_user_id, v_email, p_role, 'active', auth.uid(), now()
    )
    returning * into v_member;
  end if;

  select full_name into v_profile_name
  from public.profiles
  where id = v_user_id;

  return jsonb_build_object(
    'member_id', v_member.id,
    'user_id', v_user_id,
    'group_id', p_group_id,
    'name', coalesce(v_profile_name, v_name),
    'email', v_email,
    'phone', v_phone,
    'role', v_member.role,
    'created', v_created,
    'must_change_password', v_created,
    'temporary_password', case when v_created then p_temp_password else null end
  );
end;
$$;

revoke all on function public.add_group_member_manual(
  uuid, text, text, text, text, public.group_role
) from public;
grant execute on function public.add_group_member_manual(
  uuid, text, text, text, text, public.group_role
) to authenticated;
