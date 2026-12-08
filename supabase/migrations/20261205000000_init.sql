-- ============================================================================
-- LifeOS — All-in-One Life & Group Planning
-- Initial schema: profiles, groups, membership, lists, meals, money, events
-- Target: Supabase / PostgreSQL 15+
-- ============================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
do $$ begin
  create type public.group_role as enum ('owner', 'admin', 'member');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.member_status as enum ('invited', 'active');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.shopping_category as enum (
    'produce', 'dairy', 'bakery', 'meat', 'pantry',
    'household', 'personal', 'beverages', 'other'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.meal_type as enum ('breakfast', 'lunch', 'dinner', 'snacks');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.transaction_type as enum ('income', 'expense');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.transaction_category as enum (
    'food', 'bills', 'travel', 'shopping', 'functions',
    'health', 'education', 'entertainment', 'rent', 'other'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.split_type as enum ('equal', 'custom', 'none');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.event_type as enum (
    'birthday', 'anniversary', 'wedding', 'function', 'trip', 'other'
  );
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------------
-- Profiles (1:1 with auth.users)
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  email       text not null,
  full_name   text not null default '',
  avatar_url  text,
  currency    text not null default 'INR' check (char_length(currency) = 3),
  locale      text not null default 'en-IN',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Groups / workspaces
-- ---------------------------------------------------------------------------
create table if not exists public.groups (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(name) between 1 and 80),
  description text,
  emoji       text not null default '🏡',
  color       text not null default 'sage',
  currency    text not null default 'INR' check (char_length(currency) = 3),
  is_personal boolean not null default false,
  owner_id    uuid not null references public.profiles (id) on delete cascade,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table if not exists public.group_members (
  id            uuid primary key default gen_random_uuid(),
  group_id      uuid not null references public.groups (id) on delete cascade,
  user_id       uuid references public.profiles (id) on delete cascade,
  email         text not null,
  role          public.group_role not null default 'member',
  status        public.member_status not null default 'active',
  invite_token  uuid not null default gen_random_uuid() unique,
  invited_by    uuid references public.profiles (id) on delete set null,
  created_at    timestamptz not null default now(),
  joined_at     timestamptz,
  constraint group_members_active_has_user
    check (status = 'invited' or user_id is not null)
);

create unique index if not exists group_members_group_email_key
  on public.group_members (group_id, lower(email));
create index if not exists group_members_user_idx
  on public.group_members (user_id) where user_id is not null;
create index if not exists group_members_group_idx
  on public.group_members (group_id);

-- ---------------------------------------------------------------------------
-- Membership helpers (security definer to avoid RLS recursion)
-- ---------------------------------------------------------------------------
create or replace function public.is_group_member(gid uuid)
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.group_members
    where group_id = gid
      and user_id = auth.uid()
      and status = 'active'
  );
$$;

create or replace function public.is_group_admin(gid uuid)
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.group_members
    where group_id = gid
      and user_id = auth.uid()
      and status = 'active'
      and role in ('owner', 'admin')
  );
$$;

create or replace function public.is_group_owner(gid uuid)
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.group_members
    where group_id = gid
      and user_id = auth.uid()
      and status = 'active'
      and role = 'owner'
  );
$$;

create or replace function public.shares_group_with(target uuid)
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.group_members mine
    join public.group_members theirs on theirs.group_id = mine.group_id
    where mine.user_id = auth.uid()
      and mine.status = 'active'
      and theirs.user_id = target
      and theirs.status = 'active'
  );
$$;

-- ---------------------------------------------------------------------------
-- Events (defined before transactions so expenses can link to an event)
-- ---------------------------------------------------------------------------
create table if not exists public.events (
  id          uuid primary key default gen_random_uuid(),
  group_id    uuid not null references public.groups (id) on delete cascade,
  title       text not null check (char_length(title) between 1 and 120),
  event_type  public.event_type not null default 'other',
  event_date  date not null,
  end_date    date,
  location    text,
  description text,
  budget      numeric(12, 2) check (budget is null or budget >= 0),
  emoji       text not null default '✨',
  created_by  uuid not null references public.profiles (id) on delete cascade,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint events_date_order check (end_date is null or end_date >= event_date)
);

create index if not exists events_group_date_idx
  on public.events (group_id, event_date);

create table if not exists public.event_checklist_items (
  id          uuid primary key default gen_random_uuid(),
  event_id    uuid not null references public.events (id) on delete cascade,
  title       text not null check (char_length(title) between 1 and 160),
  is_done     boolean not null default false,
  assigned_to uuid references public.profiles (id) on delete set null,
  due_date    date,
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists event_checklist_event_idx
  on public.event_checklist_items (event_id);

-- ---------------------------------------------------------------------------
-- Shopping lists
-- ---------------------------------------------------------------------------
create table if not exists public.shopping_lists (
  id          uuid primary key default gen_random_uuid(),
  group_id    uuid not null references public.groups (id) on delete cascade,
  name        text not null check (char_length(name) between 1 and 80),
  emoji       text not null default '🛒',
  color       text not null default 'sage',
  kind        text not null default 'shopping' check (kind in ('shopping', 'todo')),
  is_archived boolean not null default false,
  created_by  uuid not null references public.profiles (id) on delete cascade,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists shopping_lists_group_idx
  on public.shopping_lists (group_id);

create table if not exists public.shopping_items (
  id          uuid primary key default gen_random_uuid(),
  list_id     uuid not null references public.shopping_lists (id) on delete cascade,
  name        text not null check (char_length(name) between 1 and 160),
  category    public.shopping_category not null default 'other',
  quantity    text,
  unit        text,
  notes       text,
  is_checked  boolean not null default false,
  checked_by  uuid references public.profiles (id) on delete set null,
  checked_at  timestamptz,
  assigned_to uuid references public.profiles (id) on delete set null,
  created_by  uuid not null references public.profiles (id) on delete cascade,
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists shopping_items_list_idx
  on public.shopping_items (list_id);
create index if not exists shopping_items_open_idx
  on public.shopping_items (list_id) where is_checked = false;

-- ---------------------------------------------------------------------------
-- Meals
-- ---------------------------------------------------------------------------
create table if not exists public.meal_templates (
  id                uuid primary key default gen_random_uuid(),
  group_id          uuid not null references public.groups (id) on delete cascade,
  name              text not null check (char_length(name) between 1 and 120),
  emoji             text not null default '🍲',
  default_meal_type public.meal_type not null default 'dinner',
  ingredients       jsonb not null default '[]'::jsonb,
  notes             text,
  created_by        uuid not null references public.profiles (id) on delete cascade,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  constraint meal_templates_ingredients_is_array
    check (jsonb_typeof(ingredients) = 'array')
);

create index if not exists meal_templates_group_idx
  on public.meal_templates (group_id);

create table if not exists public.meal_plans (
  id          uuid primary key default gen_random_uuid(),
  group_id    uuid not null references public.groups (id) on delete cascade,
  plan_date   date not null,
  meal_type   public.meal_type not null,
  title       text not null check (char_length(title) between 1 and 120),
  emoji       text not null default '🍽️',
  template_id uuid references public.meal_templates (id) on delete set null,
  ingredients jsonb not null default '[]'::jsonb,
  notes       text,
  created_by  uuid not null references public.profiles (id) on delete cascade,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint meal_plans_one_per_slot unique (group_id, plan_date, meal_type),
  constraint meal_plans_ingredients_is_array
    check (jsonb_typeof(ingredients) = 'array')
);

create index if not exists meal_plans_group_date_idx
  on public.meal_plans (group_id, plan_date);

-- ---------------------------------------------------------------------------
-- Budgets & transactions
-- ---------------------------------------------------------------------------
create table if not exists public.budgets (
  id          uuid primary key default gen_random_uuid(),
  group_id    uuid not null references public.groups (id) on delete cascade,
  month       date not null,
  amount      numeric(12, 2) not null check (amount >= 0),
  created_by  uuid not null references public.profiles (id) on delete cascade,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint budgets_month_is_first check (extract(day from month) = 1),
  constraint budgets_one_per_month unique (group_id, month)
);

create index if not exists budgets_group_month_idx
  on public.budgets (group_id, month);

create table if not exists public.transactions (
  id           uuid primary key default gen_random_uuid(),
  group_id     uuid not null references public.groups (id) on delete cascade,
  type         public.transaction_type not null,
  amount       numeric(12, 2) not null check (amount > 0),
  currency     text not null default 'INR' check (char_length(currency) = 3),
  category     public.transaction_category not null default 'other',
  description  text not null check (char_length(description) between 1 and 160),
  txn_date     date not null default current_date,
  paid_by      uuid not null references public.profiles (id) on delete restrict,
  split_type   public.split_type not null default 'none',
  event_id     uuid references public.events (id) on delete set null,
  notes        text,
  created_by   uuid not null references public.profiles (id) on delete cascade,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index if not exists transactions_group_date_idx
  on public.transactions (group_id, txn_date desc);
create index if not exists transactions_event_idx
  on public.transactions (event_id) where event_id is not null;

create table if not exists public.transaction_splits (
  id             uuid primary key default gen_random_uuid(),
  transaction_id uuid not null references public.transactions (id) on delete cascade,
  user_id        uuid not null references public.profiles (id) on delete cascade,
  amount         numeric(12, 2) not null check (amount >= 0),
  is_settled     boolean not null default false,
  created_at     timestamptz not null default now(),
  constraint transaction_splits_unique unique (transaction_id, user_id)
);

create index if not exists transaction_splits_txn_idx
  on public.transaction_splits (transaction_id);
create index if not exists transaction_splits_user_idx
  on public.transaction_splits (user_id) where is_settled = false;

-- ---------------------------------------------------------------------------
-- updated_at trigger
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

do $$
declare
  t text;
begin
  foreach t in array array[
    'profiles', 'groups', 'events', 'event_checklist_items',
    'shopping_lists', 'shopping_items', 'meal_templates', 'meal_plans',
    'budgets', 'transactions'
  ]
  loop
    execute format(
      'drop trigger if exists set_updated_at on public.%I;
       create trigger set_updated_at before update on public.%I
       for each row execute function public.set_updated_at();',
      t, t
    );
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- Group creation → owner membership (security definer)
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_group()
returns trigger
language plpgsql security definer
set search_path = public
as $$
declare
  v_email text;
begin
  select email into v_email from public.profiles where id = new.owner_id;

  insert into public.group_members (group_id, user_id, email, role, status, joined_at)
  values (new.id, new.owner_id, coalesce(v_email, ''), 'owner', 'active', now())
  on conflict do nothing;

  return new;
end;
$$;

drop trigger if exists on_group_created on public.groups;
create trigger on_group_created
  after insert on public.groups
  for each row execute function public.handle_new_group();

-- ---------------------------------------------------------------------------
-- New auth user → profile + personal group + link pending invites
-- ---------------------------------------------------------------------------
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

  -- Link any invitations that were sent to this email address.
  update public.group_members
  set user_id = new.id,
      status = 'active',
      joined_at = coalesce(joined_at, now())
  where lower(email) = lower(coalesce(new.email, ''))
    and status = 'invited'
    and user_id is null;

  -- Every user gets a private personal space.
  insert into public.groups (name, emoji, color, is_personal, owner_id)
  values ('Personal', '🌿', 'sage', true, new.id)
  returning id into v_group_id;

  insert into public.group_members (group_id, user_id, email, role, status, joined_at)
  values (v_group_id, new.id, coalesce(new.email, ''), 'owner', 'active', now())
  on conflict do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Protect group ownership
-- ---------------------------------------------------------------------------
create or replace function public.protect_group_owner()
returns trigger
language plpgsql
as $$
begin
  if old.role = 'owner' and old.status = 'active' then
    -- Allow cascade deletes when the parent group is already gone.
    if exists (select 1 from public.groups where id = old.group_id) then
      raise exception 'The group owner cannot be removed or demoted';
    end if;
  end if;
  return old;
end;
$$;

drop trigger if exists protect_group_owner_delete on public.group_members;
create trigger protect_group_owner_delete
  before delete on public.group_members
  for each row execute function public.protect_group_owner();

create or replace function public.protect_group_owner_update()
returns trigger
language plpgsql
as $$
begin
  if old.role = 'owner' and new.role <> 'owner' then
    raise exception 'The group owner cannot be demoted';
  end if;
  return new;
end;
$$;

drop trigger if exists protect_group_owner_update on public.group_members;
create trigger protect_group_owner_update
  before update on public.group_members
  for each row execute function public.protect_group_owner_update();

-- Ownership is assigned when a group is created (or by the current owner).
-- Admins must not be able to promote themselves through a plain update.
create or replace function public.protect_member_role()
returns trigger
language plpgsql security definer
set search_path = public
as $$
begin
  if new.role = 'owner' and old.role <> 'owner' then
    raise exception 'Ownership cannot be assigned through a member update';
  end if;
  return new;
end;
$$;

drop trigger if exists protect_member_role on public.group_members;
create trigger protect_member_role
  before update on public.group_members
  for each row execute function public.protect_member_role();

-- Keep the owner_id and the personal flag under the owner's control. Admins
-- can rename a space or change its emoji, but cannot take it over.
create or replace function public.protect_group_owner_field()
returns trigger
language plpgsql security definer
set search_path = public
as $$
begin
  if new.owner_id <> old.owner_id and auth.uid() <> old.owner_id then
    raise exception 'Only the group owner can transfer ownership';
  end if;
  if new.is_personal <> old.is_personal then
    raise exception 'The personal-space flag cannot be changed';
  end if;
  return new;
end;
$$;

drop trigger if exists protect_group_owner_field on public.groups;
create trigger protect_group_owner_field
  before update on public.groups
  for each row execute function public.protect_group_owner_field();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.events enable row level security;
alter table public.event_checklist_items enable row level security;
alter table public.shopping_lists enable row level security;
alter table public.shopping_items enable row level security;
alter table public.meal_templates enable row level security;
alter table public.meal_plans enable row level security;
alter table public.budgets enable row level security;
alter table public.transactions enable row level security;
alter table public.transaction_splits enable row level security;

-- Profiles
drop policy if exists "profiles: read self or shared group" on public.profiles;
create policy "profiles: read self or shared group"
  on public.profiles for select to authenticated
  using (id = auth.uid() or public.shares_group_with(id));

drop policy if exists "profiles: insert self" on public.profiles;
create policy "profiles: insert self"
  on public.profiles for insert to authenticated
  with check (id = auth.uid());

drop policy if exists "profiles: update self" on public.profiles;
create policy "profiles: update self"
  on public.profiles for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- Groups
drop policy if exists "groups: read as member" on public.groups;
create policy "groups: read as member"
  on public.groups for select to authenticated
  using (public.is_group_member(id));

drop policy if exists "groups: create own" on public.groups;
create policy "groups: create own"
  on public.groups for insert to authenticated
  with check (owner_id = auth.uid());

drop policy if exists "groups: admins update" on public.groups;
create policy "groups: admins update"
  on public.groups for update to authenticated
  using (public.is_group_admin(id))
  with check (public.is_group_admin(id));

drop policy if exists "groups: owner deletes" on public.groups;
create policy "groups: owner deletes"
  on public.groups for delete to authenticated
  using (public.is_group_owner(id) and is_personal = false);

-- Group members
drop policy if exists "members: read group or self invite" on public.group_members;
create policy "members: read group or self invite"
  on public.group_members for select to authenticated
  using (
    public.is_group_member(group_id)
    or user_id = auth.uid()
    or (
      status = 'invited'
      and lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
    )
  );

drop policy if exists "members: admins invite" on public.group_members;
create policy "members: admins invite"
  on public.group_members for insert to authenticated
  with check (public.is_group_admin(group_id) and role <> 'owner');

drop policy if exists "members: admins update" on public.group_members;
create policy "members: admins update"
  on public.group_members for update to authenticated
  using (public.is_group_admin(group_id))
  with check (public.is_group_admin(group_id));

drop policy if exists "members: admin remove or self leave" on public.group_members;
create policy "members: admin remove or self leave"
  on public.group_members for delete to authenticated
  using (public.is_group_admin(group_id) or user_id = auth.uid());

-- Events
drop policy if exists "events: members read" on public.events;
create policy "events: members read"
  on public.events for select to authenticated
  using (public.is_group_member(group_id));

drop policy if exists "events: members create" on public.events;
create policy "events: members create"
  on public.events for insert to authenticated
  with check (public.is_group_member(group_id) and created_by = auth.uid());

drop policy if exists "events: creator or admin update" on public.events;
create policy "events: creator or admin update"
  on public.events for update to authenticated
  using (public.is_group_admin(group_id) or created_by = auth.uid())
  with check (public.is_group_member(group_id));

drop policy if exists "events: creator or admin delete" on public.events;
create policy "events: creator or admin delete"
  on public.events for delete to authenticated
  using (public.is_group_admin(group_id) or created_by = auth.uid());

-- Event checklist
drop policy if exists "checklist: members read" on public.event_checklist_items;
create policy "checklist: members read"
  on public.event_checklist_items for select to authenticated
  using (exists (
    select 1 from public.events e
    where e.id = event_id and public.is_group_member(e.group_id)
  ));

drop policy if exists "checklist: members create" on public.event_checklist_items;
create policy "checklist: members create"
  on public.event_checklist_items for insert to authenticated
  with check (exists (
    select 1 from public.events e
    where e.id = event_id and public.is_group_member(e.group_id)
  ));

drop policy if exists "checklist: members update" on public.event_checklist_items;
create policy "checklist: members update"
  on public.event_checklist_items for update to authenticated
  using (exists (
    select 1 from public.events e
    where e.id = event_id and public.is_group_member(e.group_id)
  ))
  with check (exists (
    select 1 from public.events e
    where e.id = event_id and public.is_group_member(e.group_id)
  ));

drop policy if exists "checklist: members delete" on public.event_checklist_items;
create policy "checklist: members delete"
  on public.event_checklist_items for delete to authenticated
  using (exists (
    select 1 from public.events e
    where e.id = event_id and public.is_group_member(e.group_id)
  ));

-- Shopping lists
drop policy if exists "lists: members read" on public.shopping_lists;
create policy "lists: members read"
  on public.shopping_lists for select to authenticated
  using (public.is_group_member(group_id));

drop policy if exists "lists: members create" on public.shopping_lists;
create policy "lists: members create"
  on public.shopping_lists for insert to authenticated
  with check (public.is_group_member(group_id) and created_by = auth.uid());

drop policy if exists "lists: creator or admin update" on public.shopping_lists;
create policy "lists: creator or admin update"
  on public.shopping_lists for update to authenticated
  using (public.is_group_admin(group_id) or created_by = auth.uid())
  with check (public.is_group_member(group_id));

drop policy if exists "lists: creator or admin delete" on public.shopping_lists;
create policy "lists: creator or admin delete"
  on public.shopping_lists for delete to authenticated
  using (public.is_group_admin(group_id) or created_by = auth.uid());

-- Shopping items
drop policy if exists "items: members read" on public.shopping_items;
create policy "items: members read"
  on public.shopping_items for select to authenticated
  using (exists (
    select 1 from public.shopping_lists l
    where l.id = list_id and public.is_group_member(l.group_id)
  ));

drop policy if exists "items: members create" on public.shopping_items;
create policy "items: members create"
  on public.shopping_items for insert to authenticated
  with check (
    created_by = auth.uid()
    and exists (
      select 1 from public.shopping_lists l
      where l.id = list_id and public.is_group_member(l.group_id)
    )
  );

drop policy if exists "items: members update" on public.shopping_items;
create policy "items: members update"
  on public.shopping_items for update to authenticated
  using (exists (
    select 1 from public.shopping_lists l
    where l.id = list_id and public.is_group_member(l.group_id)
  ))
  with check (exists (
    select 1 from public.shopping_lists l
    where l.id = list_id and public.is_group_member(l.group_id)
  ));

drop policy if exists "items: creator or admin delete" on public.shopping_items;
create policy "items: creator or admin delete"
  on public.shopping_items for delete to authenticated
  using (
    created_by = auth.uid()
    or exists (
      select 1 from public.shopping_lists l
      where l.id = list_id and public.is_group_admin(l.group_id)
    )
  );

-- Meal templates
drop policy if exists "templates: members read" on public.meal_templates;
create policy "templates: members read"
  on public.meal_templates for select to authenticated
  using (public.is_group_member(group_id));

drop policy if exists "templates: members create" on public.meal_templates;
create policy "templates: members create"
  on public.meal_templates for insert to authenticated
  with check (public.is_group_member(group_id) and created_by = auth.uid());

drop policy if exists "templates: members update" on public.meal_templates;
create policy "templates: members update"
  on public.meal_templates for update to authenticated
  using (public.is_group_member(group_id))
  with check (public.is_group_member(group_id));

drop policy if exists "templates: creator or admin delete" on public.meal_templates;
create policy "templates: creator or admin delete"
  on public.meal_templates for delete to authenticated
  using (public.is_group_admin(group_id) or created_by = auth.uid());

-- Meal plans
drop policy if exists "meals: members read" on public.meal_plans;
create policy "meals: members read"
  on public.meal_plans for select to authenticated
  using (public.is_group_member(group_id));

drop policy if exists "meals: members create" on public.meal_plans;
create policy "meals: members create"
  on public.meal_plans for insert to authenticated
  with check (public.is_group_member(group_id) and created_by = auth.uid());

drop policy if exists "meals: members update" on public.meal_plans;
create policy "meals: members update"
  on public.meal_plans for update to authenticated
  using (public.is_group_member(group_id))
  with check (public.is_group_member(group_id));

drop policy if exists "meals: creator or admin delete" on public.meal_plans;
create policy "meals: creator or admin delete"
  on public.meal_plans for delete to authenticated
  using (public.is_group_admin(group_id) or created_by = auth.uid());

-- Budgets
drop policy if exists "budgets: members read" on public.budgets;
create policy "budgets: members read"
  on public.budgets for select to authenticated
  using (public.is_group_member(group_id));

drop policy if exists "budgets: admins manage insert" on public.budgets;
create policy "budgets: admins manage insert"
  on public.budgets for insert to authenticated
  with check (public.is_group_admin(group_id) and created_by = auth.uid());

drop policy if exists "budgets: admins manage update" on public.budgets;
create policy "budgets: admins manage update"
  on public.budgets for update to authenticated
  using (public.is_group_admin(group_id))
  with check (public.is_group_admin(group_id));

drop policy if exists "budgets: admins manage delete" on public.budgets;
create policy "budgets: admins manage delete"
  on public.budgets for delete to authenticated
  using (public.is_group_admin(group_id));

-- Transactions
drop policy if exists "transactions: members read" on public.transactions;
create policy "transactions: members read"
  on public.transactions for select to authenticated
  using (public.is_group_member(group_id));

drop policy if exists "transactions: members create" on public.transactions;
create policy "transactions: members create"
  on public.transactions for insert to authenticated
  with check (public.is_group_member(group_id) and created_by = auth.uid());

drop policy if exists "transactions: creator or admin update" on public.transactions;
create policy "transactions: creator or admin update"
  on public.transactions for update to authenticated
  using (public.is_group_admin(group_id) or created_by = auth.uid())
  with check (public.is_group_member(group_id));

drop policy if exists "transactions: creator or admin delete" on public.transactions;
create policy "transactions: creator or admin delete"
  on public.transactions for delete to authenticated
  using (public.is_group_admin(group_id) or created_by = auth.uid());

-- Transaction splits
drop policy if exists "splits: members read" on public.transaction_splits;
create policy "splits: members read"
  on public.transaction_splits for select to authenticated
  using (exists (
    select 1 from public.transactions t
    where t.id = transaction_id and public.is_group_member(t.group_id)
  ));

drop policy if exists "splits: members create" on public.transaction_splits;
create policy "splits: members create"
  on public.transaction_splits for insert to authenticated
  with check (exists (
    select 1 from public.transactions t
    where t.id = transaction_id and public.is_group_member(t.group_id)
  ));

drop policy if exists "splits: members update" on public.transaction_splits;
create policy "splits: members update"
  on public.transaction_splits for update to authenticated
  using (exists (
    select 1 from public.transactions t
    where t.id = transaction_id and public.is_group_member(t.group_id)
  ))
  with check (exists (
    select 1 from public.transactions t
    where t.id = transaction_id and public.is_group_member(t.group_id)
  ));

drop policy if exists "splits: members delete" on public.transaction_splits;
create policy "splits: members delete"
  on public.transaction_splits for delete to authenticated
  using (exists (
    select 1 from public.transactions t
    where t.id = transaction_id and public.is_group_member(t.group_id)
  ));

-- ---------------------------------------------------------------------------
-- RPCs: create group, invite, accept invite
-- ---------------------------------------------------------------------------
create or replace function public.create_group(
  p_name text,
  p_emoji text default '🏡',
  p_color text default 'sage'
)
returns public.groups
language plpgsql security definer
set search_path = public
as $$
declare
  v_group public.groups;
  v_email text;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;
  if trim(coalesce(p_name, '')) = '' then
    raise exception 'Group name is required';
  end if;

  insert into public.groups (name, emoji, color, owner_id)
  values (trim(p_name), coalesce(nullif(p_emoji, ''), '🏡'), coalesce(nullif(p_color, ''), 'sage'), auth.uid())
  returning * into v_group;

  select email into v_email from public.profiles where id = auth.uid();

  insert into public.group_members (group_id, user_id, email, role, status, joined_at)
  values (v_group.id, auth.uid(), coalesce(v_email, ''), 'owner', 'active', now())
  on conflict do nothing;

  return v_group;
end;
$$;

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

  -- Refresh role and attach the account if it already exists.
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

create or replace function public.accept_invite(p_token uuid)
returns uuid
language plpgsql security definer
set search_path = public
as $$
declare
  v_group_id uuid;
  v_email text;
begin
  if auth.uid() is null then
    raise exception 'Sign in to accept this invitation';
  end if;

  v_email := lower(coalesce(auth.jwt() ->> 'email', ''));

  update public.group_members
  set user_id = auth.uid(),
      status = 'active',
      joined_at = coalesce(joined_at, now())
  where invite_token = p_token
    and status = 'invited'
    and lower(email) = v_email
  returning group_id into v_group_id;

  -- Signing up already attaches pending invites by email (handle_new_user),
  -- so opening the link afterwards should be a calm success, not an error.
  if v_group_id is null then
    select group_id into v_group_id
    from public.group_members
    where invite_token = p_token
      and status = 'active'
      and user_id = auth.uid()
      and lower(email) = v_email
    limit 1;
  end if;

  if v_group_id is null then
    raise exception 'This invite is invalid, already used, or belongs to another email';
  end if;

  return v_group_id;
end;
$$;

revoke all on function public.create_group(text, text, text) from public;
revoke all on function public.invite_member(uuid, text, public.group_role) from public;
revoke all on function public.accept_invite(uuid) from public;
grant execute on function public.create_group(text, text, text) to authenticated;
grant execute on function public.invite_member(uuid, text, public.group_role) to authenticated;
grant execute on function public.accept_invite(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Avatars bucket
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 2097152, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do nothing;

drop policy if exists "avatars: public read" on storage.objects;
create policy "avatars: public read"
  on storage.objects for select
  using (bucket_id = 'avatars');

drop policy if exists "avatars: users upload own" on storage.objects;
create policy "avatars: users upload own"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "avatars: users update own" on storage.objects;
create policy "avatars: users update own"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "avatars: users delete own" on storage.objects;
create policy "avatars: users delete own"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- ---------------------------------------------------------------------------
-- Realtime
-- ---------------------------------------------------------------------------
do $$
declare
  t text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach t in array array[
      'groups', 'group_members', 'shopping_lists', 'shopping_items',
      'meal_templates', 'meal_plans', 'transactions', 'transaction_splits',
      'budgets', 'events', 'event_checklist_items'
    ]
    loop
      if not exists (
        select 1 from pg_publication_tables
        where pubname = 'supabase_realtime'
          and schemaname = 'public'
          and tablename = t
      ) then
        execute format('alter publication supabase_realtime add table public.%I', t);
      end if;
    end loop;
  end if;
end $$;

-- Full row payloads for update/delete events.
alter table public.shopping_items replica identity full;
alter table public.meal_plans replica identity full;
alter table public.transactions replica identity full;
alter table public.events replica identity full;
alter table public.event_checklist_items replica identity full;

-- ---------------------------------------------------------------------------
-- Seed default lists for every newly-created group
-- ---------------------------------------------------------------------------
create or replace function public.seed_group_defaults()
returns trigger
language plpgsql security definer
set search_path = public
as $$
begin
  insert into public.shopping_lists (group_id, name, emoji, color, kind, created_by)
  values (new.id, 'Weekly Groceries', '🛒', 'sage', 'shopping', new.owner_id);

  insert into public.shopping_lists (group_id, name, emoji, color, kind, created_by)
  values (new.id, 'Home & To-do', '🧰', 'ochre', 'todo', new.owner_id);

  return new;
end;
$$;

drop trigger if exists seed_group_defaults on public.groups;
create trigger seed_group_defaults
  after insert on public.groups
  for each row execute function public.seed_group_defaults();

-- ---------------------------------------------------------------------------
-- Helpful composite views for dashboards (security invoker keeps RLS intact)
-- ---------------------------------------------------------------------------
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
  p.avatar_url
from public.group_members gm
left join public.profiles p on p.id = gm.user_id;

grant select on public.group_member_directory to authenticated;
