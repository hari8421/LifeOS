-- ---------------------------------------------------------------------------
-- Shared-space collaboration
--
-- Every active member can edit the content of a space they belong to. Member
-- roles stay a management action: owners and admins can change them, but the
-- owner row is immutable and the owner remains the only owner.
-- ---------------------------------------------------------------------------

-- Shopping lists: any member can rename, re-theme, archive or delete them.
drop policy if exists "lists: creator or admin update" on public.shopping_lists;
drop policy if exists "lists: members update" on public.shopping_lists;
create policy "lists: members update"
  on public.shopping_lists for update to authenticated
  using (public.is_group_member(group_id))
  with check (public.is_group_member(group_id));

drop policy if exists "lists: creator or admin delete" on public.shopping_lists;
drop policy if exists "lists: members delete" on public.shopping_lists;
create policy "lists: members delete"
  on public.shopping_lists for delete to authenticated
  using (public.is_group_member(group_id));

-- Shopping items: any member can remove an item, not just its creator.
drop policy if exists "items: creator or admin delete" on public.shopping_items;
drop policy if exists "items: members delete" on public.shopping_items;
create policy "items: members delete"
  on public.shopping_items for delete to authenticated
  using (exists (
    select 1 from public.shopping_lists l
    where l.id = list_id and public.is_group_member(l.group_id)
  ));

-- Events and their checklist: any member can edit or delete an event.
drop policy if exists "events: creator or admin update" on public.events;
drop policy if exists "events: members update" on public.events;
create policy "events: members update"
  on public.events for update to authenticated
  using (public.is_group_member(group_id))
  with check (public.is_group_member(group_id));

drop policy if exists "events: creator or admin delete" on public.events;
drop policy if exists "events: members delete" on public.events;
create policy "events: members delete"
  on public.events for delete to authenticated
  using (public.is_group_member(group_id));

-- Meal templates and plans.
drop policy if exists "templates: creator or admin delete" on public.meal_templates;
drop policy if exists "templates: members delete" on public.meal_templates;
create policy "templates: members delete"
  on public.meal_templates for delete to authenticated
  using (public.is_group_member(group_id));

drop policy if exists "meals: creator or admin delete" on public.meal_plans;
drop policy if exists "meals: members delete" on public.meal_plans;
create policy "meals: members delete"
  on public.meal_plans for delete to authenticated
  using (public.is_group_member(group_id));

-- Budgets: any member can set or clear the monthly budget.
drop policy if exists "budgets: admins manage insert" on public.budgets;
drop policy if exists "budgets: members manage insert" on public.budgets;
create policy "budgets: members manage insert"
  on public.budgets for insert to authenticated
  with check (public.is_group_member(group_id) and created_by = auth.uid());

drop policy if exists "budgets: admins manage update" on public.budgets;
drop policy if exists "budgets: members manage update" on public.budgets;
create policy "budgets: members manage update"
  on public.budgets for update to authenticated
  using (public.is_group_member(group_id))
  with check (public.is_group_member(group_id));

drop policy if exists "budgets: admins manage delete" on public.budgets;
drop policy if exists "budgets: members manage delete" on public.budgets;
create policy "budgets: members manage delete"
  on public.budgets for delete to authenticated
  using (public.is_group_member(group_id));

-- Transactions: any member can correct or remove spending they can see.
drop policy if exists "transactions: creator or admin update" on public.transactions;
drop policy if exists "transactions: members update" on public.transactions;
create policy "transactions: members update"
  on public.transactions for update to authenticated
  using (public.is_group_member(group_id))
  with check (public.is_group_member(group_id));

drop policy if exists "transactions: creator or admin delete" on public.transactions;
drop policy if exists "transactions: members delete" on public.transactions;
create policy "transactions: members delete"
  on public.transactions for delete to authenticated
  using (public.is_group_member(group_id));

-- A role can only be promoted through the RPC, never by writing a second
-- owner row directly through PostgREST.
create or replace function public.protect_group_owner_role()
returns trigger
language plpgsql
as $$
begin
  if new.role = 'owner' and old.role <> 'owner' then
    raise exception 'A space can only have one owner';
  end if;
  return new;
end;
$$;

drop trigger if exists protect_group_owner_role on public.group_members;
create trigger protect_group_owner_role
  before update on public.group_members
  for each row execute function public.protect_group_owner_role();

-- Owners and admins can change another active/pending member between member and
-- admin. The owner row is never editable and ownership cannot be transferred
-- through this function.
create or replace function public.update_group_member_role(
  p_member_id uuid,
  p_role public.group_role
)
returns public.group_members
language plpgsql security definer
set search_path = public
as $$
declare
  v_member public.group_members;
  v_is_personal boolean;
begin
  select * into v_member
  from public.group_members
  where id = p_member_id;

  if v_member.id is null then
    raise exception 'That member does not exist';
  end if;

  if not public.is_group_admin(v_member.group_id) then
    raise exception 'Only space owners and admins can change member roles';
  end if;

  select is_personal into v_is_personal
  from public.groups
  where id = v_member.group_id;

  if v_is_personal then
    raise exception 'Personal spaces stay private';
  end if;

  if v_member.role = 'owner' or p_role = 'owner' then
    raise exception 'The space owner role cannot be changed';
  end if;

  update public.group_members
  set role = p_role
  where id = p_member_id
  returning * into v_member;

  return v_member;
end;
$$;

revoke all on function public.update_group_member_role(uuid, public.group_role)
  from public, anon, authenticated;
grant execute on function public.update_group_member_role(uuid, public.group_role)
  to authenticated;
