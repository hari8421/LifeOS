import {
  isThisMonth,
  isEventPast,
  isEventWithinNextDays,
  monthKey,
  todayISO,
} from "./dates";
import type {
  Budget,
  ChecklistItem,
  GroupMember,
  LifeEvent,
  MealPlan,
  ShoppingItem,
  ShoppingList,
  Transaction,
  TransactionCategory,
  Workspace,
} from "./types";
import { percent } from "./utils";

export function inGroups<T extends { groupId: string }>(rows: T[], groupIds: Set<string>) {
  return rows.filter((row) => groupIds.has(row.groupId));
}

export function scopeMembers(
  workspace: Workspace | undefined,
  groupIds: Set<string>,
  activeOnly = true,
) {
  return (workspace?.members ?? []).filter(
    (member) => groupIds.has(member.groupId) && (!activeOnly || member.status === "active"),
  );
}

export function memberName(workspace: Workspace | undefined, userId?: string | null) {
  if (!userId) return "Unassigned";
  return (
    workspace?.members.find((member) => member.userId === userId)?.name ??
    workspace?.profile.name ??
    "Unknown"
  );
}

export function memberFor(
  workspace: Workspace | undefined,
  userId?: string | null,
): GroupMember | undefined {
  if (!userId) return undefined;
  return workspace?.members.find((member) => member.userId === userId);
}

export function scopeLists(workspace: Workspace | undefined, groupIds: Set<string>) {
  return (workspace?.lists ?? []).filter(
    (list) => groupIds.has(list.groupId) && !list.isArchived,
  );
}

export function scopeItems(
  workspace: Workspace | undefined,
  lists: ShoppingList[],
) {
  const listIds = new Set(lists.map((list) => list.id));
  return (workspace?.items ?? []).filter((item) => listIds.has(item.listId));
}

export interface ShoppingSummary {
  pending: number;
  completed: number;
  total: number;
  progress: number;
}

export function shoppingSummary(items: ShoppingItem[]): ShoppingSummary {
  const completed = items.filter((item) => item.checked).length;
  const total = items.length;
  return {
    pending: total - completed,
    completed,
    total,
    progress: percent(completed, total),
  };
}

export function todayMeals(
  workspace: Workspace | undefined,
  groupIds: Set<string>,
): MealPlan[] {
  const order = { breakfast: 0, lunch: 1, dinner: 2, snacks: 3 };
  return inGroups(workspace?.mealPlans ?? [], groupIds)
    .filter((plan) => plan.date === todayISO())
    .sort((a, b) => order[a.mealType] - order[b.mealType]);
}

export function upcomingEvents(
  workspace: Workspace | undefined,
  groupIds: Set<string>,
  days = 7,
): LifeEvent[] {
  return inGroups(workspace?.events ?? [], groupIds)
    .filter((event) => isEventWithinNextDays(event.date, event.endDate, days))
    .sort((a, b) => a.date.localeCompare(b.date));
}

export function nextEvent(
  workspace: Workspace | undefined,
  groupIds: Set<string>,
): LifeEvent | undefined {
  return inGroups(workspace?.events ?? [], groupIds)
    .filter((event) => !isEventPast(event.date, event.endDate))
    .sort((a, b) => a.date.localeCompare(b.date))[0];
}

export function monthBudgets(
  workspace: Workspace | undefined,
  groupIds: Set<string>,
  month = monthKey(),
): Budget[] {
  return inGroups(workspace?.budgets ?? [], groupIds).filter(
    (budget) => budget.month.slice(0, 7) === month,
  );
}

export function monthTransactions(
  workspace: Workspace | undefined,
  groupIds: Set<string>,
  month = monthKey(),
): Transaction[] {
  return inGroups(workspace?.transactions ?? [], groupIds).filter((transaction) =>
    isThisMonth(transaction.date, month),
  );
}

export interface MonthlySummary {
  budget: number;
  spent: number;
  income: number;
  remaining: number;
  progress: number;
  categories: { category: TransactionCategory; total: number }[];
  transactions: Transaction[];
  budgets: Budget[];
}

export function monthlySummary(
  workspace: Workspace | undefined,
  groupIds: Set<string>,
  month = monthKey(),
): MonthlySummary {
  const budgets = monthBudgets(workspace, groupIds, month);
  const transactions = monthTransactions(workspace, groupIds, month);
  const budget = budgets.reduce((sum, item) => sum + item.amount, 0);
  const spent = transactions
    .filter((transaction) => transaction.type === "expense")
    .reduce((sum, transaction) => sum + transaction.amount, 0);
  const income = transactions
    .filter((transaction) => transaction.type === "income")
    .reduce((sum, transaction) => sum + transaction.amount, 0);
  const categoryMap = new Map<TransactionCategory, number>();
  transactions
    .filter((transaction) => transaction.type === "expense")
    .forEach((transaction) => {
      categoryMap.set(
        transaction.category,
        (categoryMap.get(transaction.category) ?? 0) + transaction.amount,
      );
    });
  const categories = Array.from(categoryMap.entries())
    .map(([category, total]) => ({ category, total }))
    .sort((a, b) => b.total - a.total);

  return {
    budget,
    spent,
    income,
    remaining: budget - spent,
    progress: percent(spent, budget),
    categories,
    transactions,
    budgets,
  };
}

export function eventSpend(workspace: Workspace | undefined, eventId: string) {
  return (workspace?.transactions ?? [])
    .filter(
      (transaction) =>
        transaction.eventId === eventId && transaction.type === "expense",
    )
    .reduce((sum, transaction) => sum + transaction.amount, 0);
}

export function eventChecklist(
  workspace: Workspace | undefined,
  eventId: string,
): ChecklistItem[] {
  return (workspace?.checklist ?? [])
    .filter((item) => item.eventId === eventId)
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

export interface Settlement {
  fromId: string;
  fromName: string;
  toId: string;
  toName: string;
  amount: number;
}

export function computeSettlements(
  transactions: Transaction[],
  members: GroupMember[],
): Settlement[] {
  const groupIds = Array.from(new Set(transactions.map((transaction) => transaction.groupId)));
  return groupIds.flatMap((groupId) =>
    computeGroupSettlements(
      transactions.filter((transaction) => transaction.groupId === groupId),
      members.filter((member) => member.groupId === groupId),
    ),
  );
}

function computeGroupSettlements(
  transactions: Transaction[],
  members: GroupMember[],
): Settlement[] {
  const net = new Map<string, number>();

  transactions
    .filter((transaction) => transaction.type === "expense")
    .forEach((transaction) => {
      const splits = transaction.splitAmong.filter((split) => !split.settled);
      if (!splits.length) return;
      splits.forEach((split) => {
        if (split.userId === transaction.paidBy) return;
        net.set(transaction.paidBy, (net.get(transaction.paidBy) ?? 0) + split.amount);
        net.set(split.userId, (net.get(split.userId) ?? 0) - split.amount);
      });
    });

  const creditors = Array.from(net.entries())
    .filter(([, amount]) => amount > 0.01)
    .map(([userId, amount]) => ({ userId, amount }))
    .sort((a, b) => b.amount - a.amount);
  const debtors = Array.from(net.entries())
    .filter(([, amount]) => amount < -0.01)
    .map(([userId, amount]) => ({ userId, amount: -amount }))
    .sort((a, b) => b.amount - a.amount);

  const nameFor = (userId: string) =>
    members.find((member) => member.userId === userId)?.name ?? "Someone";

  const settlements: Settlement[] = [];
  let creditorIndex = 0;
  let debtorIndex = 0;
  const workingCreditors = creditors.map((item) => ({ ...item }));
  const workingDebtors = debtors.map((item) => ({ ...item }));

  while (creditorIndex < workingCreditors.length && debtorIndex < workingDebtors.length) {
    const creditor = workingCreditors[creditorIndex];
    const debtor = workingDebtors[debtorIndex];
    const amount = Math.min(creditor.amount, debtor.amount);
    if (amount > 0.01) {
      settlements.push({
        fromId: debtor.userId,
        fromName: nameFor(debtor.userId),
        toId: creditor.userId,
        toName: nameFor(creditor.userId),
        amount: Math.round(amount * 100) / 100,
      });
    }
    creditor.amount -= amount;
    debtor.amount -= amount;
    if (creditor.amount <= 0.01) creditorIndex += 1;
    if (debtor.amount <= 0.01) debtorIndex += 1;
  }

  return settlements;
}

export function userSettlementPosition(
  settlements: Settlement[],
  userId: string,
): { owed: number; owes: number } {
  return settlements.reduce(
    (acc, settlement) => {
      if (settlement.toId === userId) acc.owed += settlement.amount;
      if (settlement.fromId === userId) acc.owes += settlement.amount;
      return acc;
    },
    { owed: 0, owes: 0 },
  );
}
