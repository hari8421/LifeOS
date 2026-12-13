import { format } from "date-fns";
import { createDemoWorkspace } from "./demo-data";
import type { ID, Workspace } from "./types";
import { uid, nameFromEmail } from "./utils";
import {
  cleanIngredientList,
  guessShoppingCategory,
  type InviteResult,
  type WorkspaceRepo,
} from "./repository";

const STORAGE_KEY = "lifeos.workspace.v1";
const STORAGE_VERSION = 1;

interface StoredWorkspace {
  version: number;
  workspace: Workspace;
}

let memoryWorkspace: Workspace | null = null;
let storageUnavailable = false;

export function isLocalWorkspacePersistent() {
  return !storageUnavailable;
}

function canUseStorage() {
  try {
    return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
  } catch {
    return false;
  }
}

function persist(workspace: Workspace) {
  memoryWorkspace = workspace;
  if (!canUseStorage()) {
    storageUnavailable = true;
    return;
  }
  try {
    const payload: StoredWorkspace = { version: STORAGE_VERSION, workspace };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    storageUnavailable = false;
  } catch {
    // Continue from the same in-memory snapshot instead of losing each edit.
    storageUnavailable = true;
  }
}

export function readLocalWorkspace(): Workspace {
  if (canUseStorage() && !storageUnavailable) {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as StoredWorkspace;
        if (parsed?.version === STORAGE_VERSION && parsed.workspace?.profile) {
          memoryWorkspace = {
            ...parsed.workspace,
            reminders: Array.isArray(parsed.workspace.reminders)
              ? parsed.workspace.reminders
              : [],
          };
          return memoryWorkspace;
        }
      }
    } catch {
      storageUnavailable = true;
    }
  }
  if (memoryWorkspace) return memoryWorkspace;
  const seeded = createDemoWorkspace();
  persist(seeded);
  return seeded;
}

export function resetLocalWorkspace(): Workspace {
  const seeded = createDemoWorkspace();
  persist(seeded);
  return seeded;
}

function mutate(updater: (workspace: Workspace) => Workspace): Workspace {
  const next = updater(readLocalWorkspace());
  persist(next);
  return next;
}

function addMonthsKey(date = new Date()) {
  return format(date, "yyyy-MM");
}

export const localRepo: WorkspaceRepo = {
  async loadWorkspace() {
    return readLocalWorkspace();
  },

  async updateProfile(patch) {
    return mutate((workspace) => {
      const profile = {
        ...workspace.profile,
        ...(patch.name !== undefined ? { name: patch.name } : {}),
        ...(patch.phone !== undefined ? { phone: patch.phone } : {}),
        ...(patch.currency !== undefined ? { currency: patch.currency } : {}),
        ...(patch.avatarUrl !== undefined ? { avatarUrl: patch.avatarUrl } : {}),
      };
      return {
        ...workspace,
        profile,
        members: workspace.members.map((member) =>
          member.userId === profile.id
            ? {
                ...member,
                name: profile.name,
                email: profile.email,
                phone: profile.phone,
                avatarUrl: profile.avatarUrl,
              }
            : member,
        ),
      };
    });
  },

  async createGroup({ name, emoji, color }) {
    return mutate((workspace) => {
      const groupId = uid("g");
      const group = {
        id: groupId,
        name,
        description: null,
        emoji,
        color,
        currency: workspace.profile.currency,
        isPersonal: false,
        ownerId: workspace.profile.id,
        createdAt: new Date().toISOString(),
      };
      const member = {
        id: uid("gm"),
        groupId,
        userId: workspace.profile.id,
        name: workspace.profile.name,
        email: workspace.profile.email,
        role: "owner" as const,
        status: "active" as const,
      };
      const base = Date.now().toString(36);
      const lists = [
        {
          id: `l_${base}_groceries`,
          groupId,
          name: "Weekly groceries",
          emoji: "🛒",
          color: "sage",
          kind: "shopping" as const,
          isArchived: false,
          createdBy: workspace.profile.id,
          createdAt: new Date().toISOString(),
        },
        {
          id: `l_${base}_todo`,
          groupId,
          name: "Home & to-do",
          emoji: "🧰",
          color: "ochre",
          kind: "todo" as const,
          isArchived: false,
          createdBy: workspace.profile.id,
          createdAt: new Date().toISOString(),
        },
      ];
      return {
        ...workspace,
        groups: [...workspace.groups, group],
        members: [...workspace.members, member],
        lists: [...workspace.lists, ...lists],
      };
    });
  },

  async inviteMember({ groupId, email, role }) {
    const normalized = email.trim().toLowerCase();
    let token = crypto.randomUUID ? crypto.randomUUID() : uid("invite");
    const workspace = mutate((current) => {
      const existing = current.members.find(
        (member) => member.groupId === groupId && member.email.toLowerCase() === normalized,
      );
      if (existing) {
        token = existing.inviteToken ?? token;
        return {
          ...current,
          members: current.members.map((member) =>
            member.id === existing.id ? { ...member, role } : member,
          ),
        };
      }
      const known = current.members.find(
        (member) => member.email.toLowerCase() === normalized && member.status === "active",
      );
      const nextMember = {
        id: uid("gm"),
        groupId,
        userId: known?.userId ?? null,
        name: known?.name ?? nameFromEmail(normalized),
        email: normalized,
        role,
        status: known ? ("active" as const) : ("invited" as const),
        inviteToken: token,
      };
      return { ...current, members: [...current.members, nextMember] };
    });
    const result: InviteResult = { token, email: normalized, workspace };
    return result;
  },

  async addMemberManual({ groupId, name, email, phone, tempPassword, role }) {
    const normalized = email.trim().toLowerCase();
    const workspace = mutate((current) => {
      if (
        current.members.some(
          (member) =>
            member.groupId === groupId && member.email.toLowerCase() === normalized,
        )
      ) {
        throw new Error("That person is already in this space");
      }
      const known = current.members.find(
        (member) => member.email.toLowerCase() === normalized && member.status === "active",
      );
      const member = {
        id: uid("gm"),
        groupId,
        userId: known?.userId ?? uid("u"),
        name: name.trim() || known?.name || nameFromEmail(normalized),
        email: normalized,
        phone: phone?.trim() || null,
        role,
        status: "active" as const,
      };
      return { ...current, members: [...current.members, member] };
    });
    const member = workspace.members.find(
      (item) => item.groupId === groupId && item.email.toLowerCase() === normalized,
    )!;
    return {
      memberId: member.id,
      userId: member.userId ?? member.id,
      groupId,
      name: member.name,
      email: member.email,
      phone: member.phone ?? null,
      role: member.role,
      created: true,
      tempPassword,
      mustChangePassword: true,
      workspace,
    };
  },

  async updateMemberRole({ memberId, role }) {
    return mutate((workspace) => ({
      ...workspace,
      members: workspace.members.map((member) =>
        member.id === memberId && member.role !== "owner" ? { ...member, role } : member,
      ),
    }));
  },

  async createList(input) {
    return mutate((workspace) => ({
      ...workspace,
      lists: [
        ...workspace.lists,
        {
          id: uid("l"),
          groupId: input.groupId,
          name: input.name,
          emoji: input.emoji,
          color: input.color,
          kind: input.kind,
          isArchived: false,
          createdBy: workspace.profile.id,
          createdAt: new Date().toISOString(),
        },
      ],
    }));
  },

  async deleteList(listId) {
    return mutate((workspace) => ({
      ...workspace,
      lists: workspace.lists.filter((list) => list.id !== listId),
      items: workspace.items.filter((item) => item.listId !== listId),
    }));
  },

  async addItem(input) {
    return mutate((workspace) => ({
      ...workspace,
      items: [
        ...workspace.items,
        {
          id: uid("si"),
          listId: input.listId,
          name: input.name,
          category: input.category,
          quantity: input.quantity ?? null,
          unit: input.unit ?? null,
          notes: input.notes ?? null,
          checked: false,
          checkedBy: null,
          checkedAt: null,
          assignedTo: input.assignedTo ?? null,
          createdBy: workspace.profile.id,
          sortOrder: workspace.items.length,
          createdAt: new Date().toISOString(),
        },
      ],
    }));
  },

  async toggleItem({ itemId, checked, userId }) {
    return mutate((workspace) => ({
      ...workspace,
      items: workspace.items.map((item) =>
        item.id === itemId
          ? {
              ...item,
              checked,
              checkedBy: checked ? userId : null,
              checkedAt: checked ? new Date().toISOString() : null,
            }
          : item,
      ),
    }));
  },

  async deleteItem(itemId) {
    return mutate((workspace) => ({
      ...workspace,
      items: workspace.items.filter((item) => item.id !== itemId),
    }));
  },

  async clearCompleted(listId) {
    return mutate((workspace) => ({
      ...workspace,
      items: workspace.items.filter((item) => !(item.listId === listId && item.checked)),
    }));
  },

  async saveMealPlan(input) {
    return mutate((workspace) => {
      const current = input.id
        ? workspace.mealPlans.find((plan) => plan.id === input.id)
        : undefined;
      if (input.id && !current) throw new Error("This meal no longer exists. Please reopen it.");
      const conflict = workspace.mealPlans.find(
        (plan) =>
          plan.id !== input.id &&
          plan.groupId === input.groupId &&
          plan.date === input.date &&
          plan.mealType === input.mealType,
      );
      if (conflict) {
        throw new Error(`${conflict.title} is already planned for this slot.`);
      }
      if (current) {
        return {
          ...workspace,
          mealPlans: workspace.mealPlans.map((plan) =>
            plan.id === current.id
              ? {
                  ...plan,
                  groupId: input.groupId,
                  date: input.date,
                  mealType: input.mealType,
                  title: input.title,
                  emoji: input.emoji,
                  ingredients: input.ingredients,
                  notes: input.notes ?? null,
                  templateId: input.templateId ?? null,
                }
              : plan,
          ),
        };
      }
      return {
        ...workspace,
        mealPlans: [
          ...workspace.mealPlans,
          {
            id: uid("mp"),
            groupId: input.groupId,
            date: input.date,
            mealType: input.mealType,
            title: input.title,
            emoji: input.emoji,
            templateId: input.templateId ?? null,
            ingredients: input.ingredients,
            notes: input.notes ?? null,
            createdBy: workspace.profile.id,
          },
        ],
      };
    });
  },

  async deleteMealPlan(planId) {
    return mutate((workspace) => ({
      ...workspace,
      mealPlans: workspace.mealPlans.filter((plan) => plan.id !== planId),
    }));
  },

  async saveMealTemplate(input) {
    return mutate((workspace) => ({
      ...workspace,
      mealTemplates: [
        ...workspace.mealTemplates,
        {
          id: uid("mt"),
          groupId: input.groupId,
          name: input.name,
          emoji: input.emoji,
          defaultMealType: input.defaultMealType,
          ingredients: input.ingredients,
          notes: null,
          createdBy: workspace.profile.id,
        },
      ],
    }));
  },

  async deleteMealTemplate(templateId) {
    return mutate((workspace) => ({
      ...workspace,
      mealTemplates: workspace.mealTemplates.filter((template) => template.id !== templateId),
      mealPlans: workspace.mealPlans.map((plan) =>
        plan.templateId === templateId ? { ...plan, templateId: null } : plan,
      ),
    }));
  },

  async sendIngredientsToShoppingList({ groupId, ingredients, listId }) {
    const clean = cleanIngredientList(ingredients);
    if (!clean.length) return { added: 0 };

    let added = 0;
    let targetListId = listId;
    const workspace = mutate((current) => {
      let target = targetListId
        ? current.lists.find((list) => list.id === targetListId)
        : current.lists.find(
            (list) =>
              list.groupId === groupId &&
              list.kind === "shopping" &&
              !list.isArchived &&
              /grocer/i.test(list.name),
          ) ?? current.lists.find((list) => list.groupId === groupId && list.kind === "shopping");

      let lists = current.lists;
      if (!target) {
        target = {
          id: uid("l"),
          groupId,
          name: "Weekly groceries",
          emoji: "🛒",
          color: "sage",
          kind: "shopping",
          isArchived: false,
          createdBy: current.profile.id,
          createdAt: new Date().toISOString(),
        };
        lists = [...lists, target];
      }
      targetListId = target.id;

      const existing = new Set(
        current.items
          .filter((item) => item.listId === target!.id)
          .map((item) => item.name.trim().toLowerCase()),
      );

      const nextItems = clean
        .filter((name) => !existing.has(name.toLowerCase()))
        .map((name, index) => {
          added += 1;
          return {
            id: uid("si"),
            listId: target!.id,
            name,
            category: guessShoppingCategory(name),
            quantity: null,
            unit: null,
            notes: "Added from the meal plan",
            checked: false,
            checkedBy: null,
            checkedAt: null,
            assignedTo: null,
            createdBy: current.profile.id,
            sortOrder: current.items.length + index,
            createdAt: new Date().toISOString(),
          };
        });

      return { ...current, lists, items: [...current.items, ...nextItems] };
    });

    return { workspace, added, listId: targetListId };
  },

  async saveTransaction(input) {
    return mutate((workspace) => {
      const splitAmong =
        input.type === "expense" && input.splitAmong.length
          ? (() => {
              const base = Math.round((input.amount / input.splitAmong.length) * 100) / 100;
              const entries = input.splitAmong.map((userId) => ({
                userId,
                amount: base,
                settled: false,
              }));
              const diff =
                Math.round((input.amount - base * entries.length) * 100) / 100;
              if (entries.length) {
                entries[entries.length - 1].amount = Math.round(
                  (entries[entries.length - 1].amount + diff) * 100,
                ) / 100;
              }
              return entries;
            })()
          : [];
      return {
        ...workspace,
        transactions: [
          ...workspace.transactions,
          {
            id: uid("t"),
            groupId: input.groupId,
            type: input.type,
            amount: input.amount,
            currency: workspace.profile.currency,
            category: input.category,
            description: input.description,
            date: input.date,
            paidBy: input.paidBy,
            splitType: splitAmong.length > 1 ? "equal" : "none",
            splitAmong,
            eventId: input.eventId ?? null,
            notes: null,
            createdBy: workspace.profile.id,
            createdAt: new Date().toISOString(),
          },
        ],
      };
    });
  },

  async deleteTransaction(transactionId) {
    return mutate((workspace) => ({
      ...workspace,
      transactions: workspace.transactions.filter((transaction) => transaction.id !== transactionId),
    }));
  },

  async setBudget({ groupId, month, amount }) {
    const canonicalMonth = `${month.slice(0, 7)}-01`;
    return mutate((workspace) => {
      const existing = workspace.budgets.find(
        (budget) => budget.groupId === groupId && budget.month.slice(0, 7) === month.slice(0, 7),
      );
      if (existing) {
        return {
          ...workspace,
          budgets: workspace.budgets.map((budget) =>
            budget.id === existing.id ? { ...budget, amount } : budget,
          ),
        };
      }
      return {
        ...workspace,
        budgets: [
          ...workspace.budgets,
          {
            id: uid("b"),
            groupId,
            month: canonicalMonth,
            amount,
            createdBy: workspace.profile.id,
          },
        ],
      };
    });
  },

  async saveEvent(input) {
    return mutate((workspace) => ({
      ...workspace,
      events: [
        ...workspace.events,
        {
          id: uid("e"),
          groupId: input.groupId,
          title: input.title,
          type: input.type,
          date: input.date,
          endDate: input.endDate ?? null,
          location: input.location ?? null,
          description: input.description ?? null,
          budget: input.budget ?? null,
          emoji: input.emoji,
          createdBy: workspace.profile.id,
        },
      ],
    }));
  },

  async deleteEvent(eventId) {
    return mutate((workspace) => ({
      ...workspace,
      events: workspace.events.filter((event) => event.id !== eventId),
      checklist: workspace.checklist.filter((item) => item.eventId !== eventId),
      transactions: workspace.transactions.map((transaction) =>
        transaction.eventId === eventId ? { ...transaction, eventId: null } : transaction,
      ),
    }));
  },

  async addChecklistItem({ eventId, title }) {
    return mutate((workspace) => ({
      ...workspace,
      checklist: [
        ...workspace.checklist,
        {
          id: uid("ci"),
          eventId,
          title,
          done: false,
          assignedTo: null,
          dueDate: null,
          sortOrder: workspace.checklist.filter((item) => item.eventId === eventId).length,
        },
      ],
    }));
  },

  async toggleChecklistItem({ itemId, done }) {
    return mutate((workspace) => ({
      ...workspace,
      checklist: workspace.checklist.map((item) =>
        item.id === itemId ? { ...item, done } : item,
      ),
    }));
  },

  async deleteChecklistItem(itemId) {
    return mutate((workspace) => ({
      ...workspace,
      checklist: workspace.checklist.filter((item) => item.id !== itemId),
    }));
  },

  async createReminder({ groupId, title, body, scheduledAt }) {
    return mutate((workspace) => ({
      ...workspace,
      reminders: [
        ...workspace.reminders,
        {
          id: uid("r"),
          groupId,
          title,
          body,
          scheduledAt,
          createdBy: workspace.profile.id,
          createdAt: new Date().toISOString(),
        },
      ],
    }));
  },

  async deleteReminder(reminderId) {
    return mutate((workspace) => ({
      ...workspace,
      reminders: workspace.reminders.filter((reminder) => reminder.id !== reminderId),
    }));
  },

  resetDemo() {
    return resetLocalWorkspace();
  },
};

export const localWorkspaceKey = STORAGE_KEY;
export const localWorkspaceVersion = STORAGE_VERSION;
export const currentMonthKey = addMonthsKey;
