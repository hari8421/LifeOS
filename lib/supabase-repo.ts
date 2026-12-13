import type {
  Budget,
  ChecklistItem,
  EventType,
  Group,
  GroupMember,
  GroupRole,
  LifeEvent,
  MealPlan,
  MealTemplate,
  Profile,
  ShoppingItem,
  ShoppingList,
  SharedReminder,
  SplitEntry,
  Transaction,
  TransactionCategory,
  Workspace,
} from "./types";
import { nameFromEmail } from "./utils";
import {
  cleanIngredientList,
  guessShoppingCategory,
  type AddMemberManualResult,
  type InviteResult,
  type NewEventInput,
  type NewMealPlanInput,
  type NewMealTemplateInput,
  type NewTransactionInput,
  type ProfilePatch,
  type WorkspaceRepo,
} from "./repository";
import { requireSupabase } from "./supabase/client";

type DbRow = Record<string, any>;

async function requireUserId() {
  const client = requireSupabase();
  const { data, error } = await client.auth.getSession();
  if (error) throw error;
  const id = data.session?.user.id;
  if (!id) throw new Error("Your session expired. Please sign in again.");
  return id;
}

function fail(error: { message?: string } | null, fallback: string) {
  if (error) throw new Error(error.message || fallback);
}

function mapProfile(row: DbRow): Profile {
  return {
    id: row.id,
    email: row.email ?? "",
    name: row.full_name ?? nameFromEmail(row.email ?? "friend"),
    phone: row.phone ?? null,
    avatarUrl: row.avatar_url ?? null,
    currency: row.currency ?? "INR",
    locale: row.locale ?? "en-IN",
    mustChangePassword: Boolean(row.must_change_password),
  };
}

function mapGroup(row: DbRow): Group {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    emoji: row.emoji ?? "🏡",
    color: row.color ?? "sage",
    currency: row.currency ?? "INR",
    isPersonal: Boolean(row.is_personal),
    ownerId: row.owner_id,
    createdAt: row.created_at,
  };
}

function mapMember(row: DbRow, profiles: Map<string, DbRow>): GroupMember {
  const profile = row.user_id ? profiles.get(row.user_id) : undefined;
  return {
    id: row.id,
    groupId: row.group_id,
    userId: row.user_id ?? null,
    name: profile?.full_name ?? nameFromEmail(row.email ?? "friend"),
    email: row.email ?? profile?.email ?? "",
    phone: profile?.phone ?? null,
    role: row.role,
    status: row.status,
    inviteToken: row.invite_token,
    avatarUrl: profile?.avatar_url ?? null,
  };
}

function mapList(row: DbRow): ShoppingList {
  return {
    id: row.id,
    groupId: row.group_id,
    name: row.name,
    emoji: row.emoji ?? "🛒",
    color: row.color ?? "sage",
    kind: row.kind === "todo" ? "todo" : "shopping",
    isArchived: Boolean(row.is_archived),
    createdBy: row.created_by,
    createdAt: row.created_at,
  };
}

function mapItem(row: DbRow): ShoppingItem {
  return {
    id: row.id,
    listId: row.list_id,
    name: row.name,
    category: row.category,
    quantity: row.quantity,
    unit: row.unit,
    notes: row.notes,
    checked: Boolean(row.is_checked),
    checkedBy: row.checked_by,
    checkedAt: row.checked_at,
    assignedTo: row.assigned_to,
    createdBy: row.created_by,
    sortOrder: row.sort_order ?? 0,
    createdAt: row.created_at,
  };
}

function mapTemplate(row: DbRow): MealTemplate {
  return {
    id: row.id,
    groupId: row.group_id,
    name: row.name,
    emoji: row.emoji ?? "🍲",
    defaultMealType: row.default_meal_type,
    ingredients: Array.isArray(row.ingredients)
      ? row.ingredients.filter((item: unknown): item is string => typeof item === "string")
      : [],
    notes: row.notes,
    createdBy: row.created_by,
  };
}

function mapPlan(row: DbRow): MealPlan {
  return {
    id: row.id,
    groupId: row.group_id,
    date: row.plan_date,
    mealType: row.meal_type,
    title: row.title,
    emoji: row.emoji ?? "🍽️",
    templateId: row.template_id,
    ingredients: Array.isArray(row.ingredients)
      ? row.ingredients.filter((item: unknown): item is string => typeof item === "string")
      : [],
    notes: row.notes,
    createdBy: row.created_by,
  };
}

function mapBudget(row: DbRow): Budget {
  return {
    id: row.id,
    groupId: row.group_id,
    month: row.month,
    amount: Number(row.amount),
    createdBy: row.created_by,
  };
}

function mapTransaction(row: DbRow): Transaction {
  const rawSplits = Array.isArray(row.transaction_splits) ? row.transaction_splits : [];
  const splitAmong: SplitEntry[] = rawSplits.map((split: DbRow) => ({
    userId: split.user_id,
    amount: Number(split.amount),
    settled: Boolean(split.is_settled),
  }));
  return {
    id: row.id,
    groupId: row.group_id,
    type: row.type,
    amount: Number(row.amount),
    currency: row.currency ?? "INR",
    category: row.category as TransactionCategory,
    description: row.description,
    date: row.txn_date,
    paidBy: row.paid_by,
    splitType: row.split_type ?? "none",
    splitAmong,
    eventId: row.event_id,
    notes: row.notes,
    createdBy: row.created_by,
    createdAt: row.created_at,
  };
}

function mapEvent(row: DbRow): LifeEvent {
  return {
    id: row.id,
    groupId: row.group_id,
    title: row.title,
    type: row.event_type as EventType,
    date: row.event_date,
    endDate: row.end_date,
    location: row.location,
    description: row.description,
    budget: row.budget === null ? null : Number(row.budget),
    emoji: row.emoji ?? "✨",
    createdBy: row.created_by,
  };
}

function mapChecklist(row: DbRow): ChecklistItem {
  return {
    id: row.id,
    eventId: row.event_id,
    title: row.title,
    done: Boolean(row.is_done),
    assignedTo: row.assigned_to,
    dueDate: row.due_date,
    sortOrder: row.sort_order ?? 0,
  };
}

function mapReminder(row: DbRow): SharedReminder {
  return {
    id: row.id,
    groupId: row.group_id,
    title: row.title,
    body: row.body ?? "",
    scheduledAt: row.scheduled_at,
    createdBy: row.created_by,
    createdAt: row.created_at,
  };
}

export const supabaseRepo: WorkspaceRepo = {
  async loadWorkspace(userId, fallback) {
    const client = requireSupabase();

    let { data: profileRow, error: profileError } = await client
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .maybeSingle();

    if (profileError) fail(profileError, "Could not load your profile");

    if (!profileRow) {
      const { data: created, error } = await client
        .from("profiles")
        .upsert(
          {
            id: userId,
            email: fallback.email,
            full_name: fallback.name || nameFromEmail(fallback.email),
          },
          { onConflict: "id" },
        )
        .select("*")
        .single();
      fail(error, "Could not create your profile");
      profileRow = created;
    }

    const profile = mapProfile(profileRow!);

    const { data: groupRows, error: groupsError } = await client
      .from("groups")
      .select("*")
      .order("is_personal", { ascending: false })
      .order("created_at", { ascending: true });
    fail(groupsError, "Could not load your groups");

    const groups = (groupRows ?? []).map(mapGroup);
    const groupIds = groups.map((group) => group.id);

    if (!groupIds.length) {
      return {
        profile,
        groups: [],
        members: [],
        lists: [],
        items: [],
        mealPlans: [],
        mealTemplates: [],
        budgets: [],
        transactions: [],
        events: [],
        checklist: [],
        reminders: [],
      };
    }

    const [
      membersRes,
      listsRes,
      templatesRes,
      plansRes,
      budgetsRes,
      eventsRes,
      transactionsRes,
      remindersRes,
    ] = await Promise.all([
      client.from("group_members").select("*").in("group_id", groupIds),
      client
        .from("shopping_lists")
        .select("*")
        .in("group_id", groupIds)
        .eq("is_archived", false)
        .order("created_at", { ascending: true }),
      client.from("meal_templates").select("*").in("group_id", groupIds),
      client.from("meal_plans").select("*").in("group_id", groupIds),
      client.from("budgets").select("*").in("group_id", groupIds),
      client.from("events").select("*").in("group_id", groupIds).order("event_date"),
      client
        .from("transactions")
        .select("*, transaction_splits(*)")
        .in("group_id", groupIds)
        .order("txn_date", { ascending: false }),
      client.from("reminders").select("*").in("group_id", groupIds).order("scheduled_at"),
    ]);

    fail(membersRes.error, "Could not load group members");
    fail(listsRes.error, "Could not load lists");
    fail(templatesRes.error, "Could not load meal templates");
    fail(plansRes.error, "Could not load meal plans");
    fail(budgetsRes.error, "Could not load budgets");
    fail(eventsRes.error, "Could not load events");
    fail(transactionsRes.error, "Could not load transactions");
    fail(remindersRes.error, "Could not load reminders");

    const memberRows = membersRes.data ?? [];
    const userIds = Array.from(
      new Set(memberRows.map((row) => row.user_id).filter((id): id is string => Boolean(id))),
    );

    const profilesRes = userIds.length
      ? await client.from("profiles").select("*").in("id", userIds)
      : { data: [], error: null };
    fail(profilesRes.error, "Could not load member profiles");
    const profiles = new Map<string, DbRow>(
      (profilesRes.data ?? []).map((row: DbRow) => [row.id, row]),
    );

    const lists = (listsRes.data ?? []).map(mapList);
    const listIds = lists.map((list) => list.id);

    const itemsRes = listIds.length
      ? await client.from("shopping_items").select("*").in("list_id", listIds).order("sort_order")
      : { data: [], error: null };
    fail(itemsRes.error, "Could not load shopping items");

    const eventIds = (eventsRes.data ?? []).map((row: DbRow) => row.id);
    const checklistRes = eventIds.length
      ? await client
          .from("event_checklist_items")
          .select("*")
          .in("event_id", eventIds)
          .order("sort_order")
      : { data: [], error: null };
    fail(checklistRes.error, "Could not load event checklists");

    return {
      profile,
      groups,
      members: memberRows.map((row) => mapMember(row, profiles)),
      lists,
      items: (itemsRes.data ?? []).map(mapItem),
      mealPlans: (plansRes.data ?? []).map(mapPlan),
      mealTemplates: (templatesRes.data ?? []).map(mapTemplate),
      budgets: (budgetsRes.data ?? []).map(mapBudget),
      transactions: (transactionsRes.data ?? []).map(mapTransaction),
      events: (eventsRes.data ?? []).map(mapEvent),
      checklist: (checklistRes.data ?? []).map(mapChecklist),
      reminders: (remindersRes.data ?? []).map(mapReminder),
    };
  },

  async updateProfile(patch: ProfilePatch) {
    const client = requireSupabase();
    const userId = await requireUserId();
    const { error } = await client
      .from("profiles")
      .update({
        ...(patch.name !== undefined ? { full_name: patch.name } : {}),
        ...(patch.phone !== undefined ? { phone: patch.phone } : {}),
        ...(patch.currency !== undefined ? { currency: patch.currency } : {}),
        ...(patch.avatarUrl !== undefined ? { avatar_url: patch.avatarUrl } : {}),
      })
      .eq("id", userId);
    fail(error, "Could not update your profile");
  },

  async createGroup({ name, emoji, color }) {
    const client = requireSupabase();
    const { error } = await client.rpc("create_group", {
      p_name: name,
      p_emoji: emoji,
      p_color: color,
    });
    fail(error, "Could not create the group");
  },

  async inviteMember({ groupId, email, role }) {
    const client = requireSupabase();
    const { data, error } = await client.rpc("invite_member", {
      p_group_id: groupId,
      p_email: email,
      p_role: role,
    });
    fail(error, "Could not send the invitation");
    const row = data as DbRow;
    const result: InviteResult = {
      token: row?.invite_token ?? "",
      email: row?.email ?? email,
    };
    return result;
  },

  async addMemberManual({ groupId, name, email, phone, tempPassword, role }) {
    const client = requireSupabase();
    const { data, error } = await client.rpc("add_group_member_manual", {
      p_group_id: groupId,
      p_full_name: name,
      p_email: email,
      p_phone: phone || null,
      p_temp_password: tempPassword,
      p_role: role,
    });
    fail(error, "Could not add that person");
    const row = data as DbRow;
    const result: AddMemberManualResult = {
      memberId: row?.member_id ?? "",
      userId: row?.user_id ?? "",
      groupId: row?.group_id ?? groupId,
      name: row?.name ?? name,
      email: row?.email ?? email,
      phone: row?.phone ?? phone ?? null,
      role: (row?.role as GroupRole | undefined) ?? role,
      created: Boolean(row?.created),
      tempPassword: row?.temporary_password ?? null,
      mustChangePassword: Boolean(row?.must_change_password),
    };
    return result;
  },

  async updateMemberRole({ memberId, role }) {
    const client = requireSupabase();
    const { error } = await client.rpc("update_group_member_role", {
      p_member_id: memberId,
      p_role: role,
    });
    fail(error, "Could not change that member's role");
  },

  async createList(input) {
    const client = requireSupabase();
    const userId = await requireUserId();
    const { error } = await client.from("shopping_lists").insert({
      group_id: input.groupId,
      name: input.name,
      emoji: input.emoji,
      color: input.color,
      kind: input.kind,
      created_by: userId,
    });
    fail(error, "Could not create the list");
  },

  async deleteList(listId) {
    const client = requireSupabase();
    const { error } = await client.from("shopping_lists").delete().eq("id", listId);
    fail(error, "Could not delete the list");
  },

  async addItem(input) {
    const client = requireSupabase();
    const userId = await requireUserId();
    const { error } = await client.from("shopping_items").insert({
      list_id: input.listId,
      name: input.name,
      category: input.category,
      quantity: input.quantity || null,
      unit: input.unit || null,
      notes: input.notes || null,
      assigned_to: input.assignedTo || null,
      created_by: userId,
    });
    fail(error, "Could not add the item");
  },

  async toggleItem({ itemId, checked }) {
    const client = requireSupabase();
    const userId = await requireUserId();
    const { error } = await client
      .from("shopping_items")
      .update({
        is_checked: checked,
        checked_by: checked ? userId : null,
        checked_at: checked ? new Date().toISOString() : null,
      })
      .eq("id", itemId);
    fail(error, "Could not update the item");
  },

  async deleteItem(itemId) {
    const client = requireSupabase();
    const { error } = await client.from("shopping_items").delete().eq("id", itemId);
    fail(error, "Could not delete the item");
  },

  async clearCompleted(listId) {
    const client = requireSupabase();
    const { error } = await client
      .from("shopping_items")
      .delete()
      .eq("list_id", listId)
      .eq("is_checked", true);
    fail(error, "Could not clear completed items");
  },

  async saveMealPlan(input: NewMealPlanInput) {
    const client = requireSupabase();
    const userId = await requireUserId();
    const values = {
      group_id: input.groupId,
      plan_date: input.date,
      meal_type: input.mealType,
      title: input.title,
      emoji: input.emoji,
      template_id: input.templateId || null,
      ingredients: input.ingredients,
      notes: input.notes || null,
    };
    const { error } = input.id
      ? await client.from("meal_plans").update(values).eq("id", input.id)
      : await client.from("meal_plans").insert({ ...values, created_by: userId });
    fail(error, "Could not save the meal");
  },

  async deleteMealPlan(planId) {
    const client = requireSupabase();
    const { error } = await client.from("meal_plans").delete().eq("id", planId);
    fail(error, "Could not remove the meal");
  },

  async saveMealTemplate(input: NewMealTemplateInput) {
    const client = requireSupabase();
    const userId = await requireUserId();
    const { error } = await client.from("meal_templates").insert({
      group_id: input.groupId,
      name: input.name,
      emoji: input.emoji,
      default_meal_type: input.defaultMealType,
      ingredients: input.ingredients,
      created_by: userId,
    });
    fail(error, "Could not save the meal template");
  },

  async deleteMealTemplate(templateId) {
    const client = requireSupabase();
    const { error } = await client.from("meal_templates").delete().eq("id", templateId);
    fail(error, "Could not delete the meal template");
  },

  async sendIngredientsToShoppingList({ groupId, ingredients, listId }) {
    const client = requireSupabase();
    const userId = await requireUserId();
    const clean = cleanIngredientList(ingredients);
    if (!clean.length) return { added: 0 };

    let listQuery = client
      .from("shopping_lists")
      .select("id")
      .eq("group_id", groupId)
      .eq("kind", "shopping")
      .eq("is_archived", false);

    if (listId) {
      listQuery = listQuery.eq("id", listId);
    } else {
      listQuery = listQuery.order("created_at", { ascending: true }).limit(1);
    }

    const { data: listRows, error: listError } = await listQuery;
    fail(listError, "Could not find a shopping list");

    let targetListId = listRows?.[0]?.id as string | undefined;

    if (!targetListId) {
      const { data: created, error } = await client
        .from("shopping_lists")
        .insert({
          group_id: groupId,
          name: "Weekly groceries",
          emoji: "🛒",
          color: "sage",
          kind: "shopping",
          created_by: userId,
        })
        .select("id")
        .single();
      fail(error, "Could not create a shopping list");
      targetListId = created?.id;
    }

    if (!targetListId) return { added: 0 };

    const { data: existing, error: existingError } = await client
      .from("shopping_items")
      .select("name")
      .eq("list_id", targetListId);
    fail(existingError, "Could not read the shopping list");

    const existingNames = new Set(
      (existing ?? []).map((item) => String(item.name).trim().toLowerCase()),
    );
    const fresh = clean.filter((name) => !existingNames.has(name.toLowerCase()));

    if (fresh.length) {
      const { error } = await client.from("shopping_items").insert(
        fresh.map((name, index) => ({
          list_id: targetListId,
          name,
          category: guessShoppingCategory(name),
          notes: "Added from the meal plan",
          created_by: userId,
          sort_order: index,
        })),
      );
      fail(error, "Could not add ingredients to the shopping list");
    }

    return { added: fresh.length, listId: targetListId };
  },

  async saveTransaction(input: NewTransactionInput) {
    const client = requireSupabase();
    const userId = await requireUserId();

    const { data: profile } = await client
      .from("profiles")
      .select("currency")
      .eq("id", userId)
      .maybeSingle();

    const { data: txn, error } = await client
      .from("transactions")
      .insert({
        group_id: input.groupId,
        type: input.type,
        amount: input.amount,
        currency: profile?.currency ?? "INR",
        category: input.category,
        description: input.description,
        txn_date: input.date,
        paid_by: input.paidBy,
        split_type: input.type === "expense" && input.splitAmong.length > 1 ? "equal" : "none",
        event_id: input.eventId || null,
        created_by: userId,
      })
      .select("id")
      .single();
    fail(error, "Could not save the transaction");

    if (input.type === "expense" && input.splitAmong.length && txn?.id) {
      const base = Math.round((input.amount / input.splitAmong.length) * 100) / 100;
      const splitRows = input.splitAmong.map((splitUserId, index) => {
        const amount =
          index === input.splitAmong.length - 1
            ? Math.round((input.amount - base * (input.splitAmong.length - 1)) * 100) / 100
            : base;
        return {
          transaction_id: txn.id,
          user_id: splitUserId,
          amount,
        };
      });
      const { error: splitError } = await client.from("transaction_splits").insert(splitRows);
      if (splitError) {
        await client.from("transactions").delete().eq("id", txn.id);
        fail(splitError, "Could not split the transaction");
      }
    }
  },

  async deleteTransaction(transactionId) {
    const client = requireSupabase();
    const { error } = await client.from("transactions").delete().eq("id", transactionId);
    fail(error, "Could not delete the transaction");
  },

  async setBudget({ groupId, month, amount }) {
    const client = requireSupabase();
    const userId = await requireUserId();
    const { error } = await client.from("budgets").upsert(
      {
        group_id: groupId,
        month: `${month.slice(0, 7)}-01`,
        amount,
        created_by: userId,
      },
      { onConflict: "group_id,month" },
    );
    fail(error, "Could not save the budget");
  },

  async saveEvent(input: NewEventInput) {
    const client = requireSupabase();
    const userId = await requireUserId();
    const { error } = await client.from("events").insert({
      group_id: input.groupId,
      title: input.title,
      event_type: input.type,
      event_date: input.date,
      end_date: input.endDate || null,
      location: input.location || null,
      description: input.description || null,
      budget: input.budget ?? null,
      emoji: input.emoji,
      created_by: userId,
    });
    fail(error, "Could not save the event");
  },

  async deleteEvent(eventId) {
    const client = requireSupabase();
    const { error } = await client.from("events").delete().eq("id", eventId);
    fail(error, "Could not delete the event");
  },

  async addChecklistItem({ eventId, title }) {
    const client = requireSupabase();
    const { count, error: countError } = await client
      .from("event_checklist_items")
      .select("id", { count: "exact", head: true })
      .eq("event_id", eventId);
    fail(countError, "Could not add the checklist item");
    const { error } = await client.from("event_checklist_items").insert({
      event_id: eventId,
      title,
      sort_order: count ?? 0,
    });
    fail(error, "Could not add the checklist item");
  },

  async toggleChecklistItem({ itemId, done }) {
    const client = requireSupabase();
    const { error } = await client
      .from("event_checklist_items")
      .update({ is_done: done })
      .eq("id", itemId);
    fail(error, "Could not update the checklist");
  },

  async deleteChecklistItem(itemId) {
    const client = requireSupabase();
    const { error } = await client.from("event_checklist_items").delete().eq("id", itemId);
    fail(error, "Could not delete the checklist item");
  },

  async createReminder({ groupId, title, body, scheduledAt }) {
    const client = requireSupabase();
    const userId = await requireUserId();
    const { error } = await client.from("reminders").insert({
      group_id: groupId,
      title,
      body,
      scheduled_at: scheduledAt,
      created_by: userId,
    });
    fail(error, "Could not save the reminder");
  },

  async deleteReminder(reminderId) {
    const client = requireSupabase();
    const { error } = await client.from("reminders").delete().eq("id", reminderId);
    fail(error, "Could not delete the reminder");
  },
};
