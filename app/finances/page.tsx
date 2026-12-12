"use client";

import * as React from "react";
import {
  ArrowDownLeft,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Copy,
  Loader2,
  MoreHorizontal,
  Plus,
  ReceiptText,
  Search,
  Sparkles,
  Trash2,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { BudgetDialog, TransactionDialog } from "@/components/finances/finance-dialogs";
import { PageHeader } from "@/components/page-header";
import { UserAvatar } from "@/components/user-avatar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency } from "@/lib/currency";
import {
  addMonthsToKey,
  format,
  monthKey,
  monthKeyToDate,
  monthLabel,
  parseDate,
} from "@/lib/dates";
import { groupColorMeta, transactionCategoryMeta } from "@/lib/meta";
import { useScope } from "@/lib/scope-context";
import {
  computeSettlements,
  inGroups,
  memberFor,
  monthlySummary,
  userSettlementPosition,
  type Settlement,
} from "@/lib/selectors";
import type { Transaction } from "@/lib/types";
import { useDeleteTransaction, useWorkspaceQuery } from "@/lib/workspace-hooks";
import { cn, percent } from "@/lib/utils";

type Filter = "all" | "expense" | "income";

export default function FinancesPage() {
  const { workspace, groups, scopeGroups, scope, label, activeGroup, personalGroup, scopeMembers } =
    useScope();
  const { isLoading, isError, error, refetch } = useWorkspaceQuery();
  const deleteTransaction = useDeleteTransaction();

  const [month, setMonth] = React.useState(() => monthKey());
  const [filter, setFilter] = React.useState<Filter>("all");
  const [search, setSearch] = React.useState("");
  const [txnOpen, setTxnOpen] = React.useState(false);
  const [budgetOpen, setBudgetOpen] = React.useState(false);
  const [budgetGroupId, setBudgetGroupId] = React.useState<string | undefined>();
  const [deleteId, setDeleteId] = React.useState<string | null>(null);

  const groupIds = React.useMemo(
    () => new Set(scopeGroups.map((group) => group.id)),
    [scopeGroups],
  );
  const monthly = React.useMemo(
    () => monthlySummary(workspace, groupIds, month),
    [workspace, groupIds, month],
  );
  const allTransactions = React.useMemo(
    () =>
      inGroups(workspace?.transactions ?? [], groupIds).sort((a, b) =>
        b.date.localeCompare(a.date),
      ),
    [workspace?.transactions, groupIds],
  );
  const settlements = React.useMemo(
    () => computeSettlements(allTransactions, scopeMembers),
    [allTransactions, scopeMembers],
  );
  const position = React.useMemo(
    () => userSettlementPosition(settlements, workspace?.profile.id ?? ""),
    [settlements, workspace?.profile.id],
  );

  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const targetMonth = params.get("month");
    const targetQuery = params.get("q");
    if (targetMonth && /^\d{4}-\d{2}$/.test(targetMonth)) setMonth(targetMonth);
    if (targetQuery) setSearch(targetQuery);
  }, []);

  const currency = workspace?.profile.currency ?? "INR";
  const currentMonth = monthKey();
  const isCurrentMonth = month === currentMonth;
  const isFutureMonth = month > currentMonth;
  const hasBudget = monthly.budgets.length > 0;

  const filteredTransactions = React.useMemo(() => {
    const query = search.trim().toLowerCase();
    return monthly.transactions
      .filter((transaction) => (filter === "all" ? true : transaction.type === filter))
      .filter((transaction) => {
        if (!query) return true;
        const meta = transactionCategoryMeta(transaction.category);
        return (
          transaction.description.toLowerCase().includes(query) ||
          meta.label.toLowerCase().includes(query)
        );
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [monthly.transactions, filter, search]);

  const daysInMonth = new Date(
    Number(month.slice(0, 4)),
    Number(month.slice(5, 7)),
    0,
  ).getDate();
  const elapsedDays = isCurrentMonth ? new Date().getDate() : daysInMonth;
  const dailyAverage = monthly.spent / Math.max(elapsedDays, 1);
  const biggestExpense = monthly.transactions
    .filter((transaction) => transaction.type === "expense")
    .sort((a, b) => b.amount - a.amount)[0];
  const topCategory = monthly.categories[0];
  const groupBudgetRows = scopeGroups.map((group) => {
    const budget = monthly.budgets.find((item) => item.groupId === group.id);
    const spent = monthly.transactions
      .filter((transaction) => transaction.groupId === group.id && transaction.type === "expense")
      .reduce((sum, transaction) => sum + transaction.amount, 0);
    return {
      group,
      budget: budget?.amount ?? 0,
      spent,
      progress: percent(spent, budget?.amount ?? 0),
    };
  });

  const deleteTarget = allTransactions.find((transaction) => transaction.id === deleteId);

  const defaultBudgetGroup =
    activeGroup?.id ??
    personalGroup?.id ??
    groups.find((group) => !group.isPersonal)?.id ??
    groups[0]?.id;

  function openBudget(groupId?: string) {
    setBudgetGroupId(groupId ?? defaultBudgetGroup);
    setBudgetOpen(true);
  }

  async function handleDelete() {
    if (!deleteId) return;
    await deleteTransaction.mutateAsync(deleteId);
    setDeleteId(null);
  }

  async function copyReminder(settlement: Settlement) {
    const text = `${settlement.fromName} owes ${settlement.toName} ${formatCurrency(
      settlement.amount,
      currency,
    )} for shared expenses.`;
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Reminder copied", { description: text });
    } catch {
      toast.error("Could not copy the reminder");
    }
  }

  if (isError && !workspace) {
    return (
      <div className="grid min-h-[50vh] place-items-center">
        <div className="max-w-md text-center">
          <p className="font-display text-2xl">Your money view didn&apos;t open.</p>
          <p className="mt-2 text-sm text-muted-foreground">
            {(error as Error)?.message ?? "Check your connection and try again."}
          </p>
          <Button className="mt-4" onClick={() => void refetch()}>
            Try again
          </Button>
        </div>
      </div>
    );
  }

  if (isLoading || !workspace) {
    return <FinancesSkeleton />;
  }

  return (
    <div>
      <PageHeader
        eyebrow={
          <>
            <span className="inline-flex items-center gap-1.5">
              <Wallet className="h-3 w-3" />
              Finances
            </span>
            <span className="h-1 w-1 rounded-full bg-border" />
            <span>{label}</span>
          </>
        }
        title={
          <>
            Money, without the <span className="text-forest-600">spreadsheet</span>
          </>
        }
        description={
          scope.type === "all"
            ? "Budgets, everyday spending and shared costs across every space — gathered into one honest picture."
            : `Budgets, everyday spending and shared costs for ${label}. See where it goes and who owes whom.`
        }
        actions={
          <>
            <Button variant="outline" onClick={() => openBudget()}>
              <Wallet className="h-4 w-4" />
              Set budget
            </Button>
            <Button onClick={() => setTxnOpen(true)}>
              <Plus className="h-4 w-4" />
              Add transaction
            </Button>
          </>
        }
      />

      <Card className="mb-4 p-3 sm:p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => setMonth((value) => addMonthsToKey(value, -1))}
              aria-label="Previous month"
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => setMonth((value) => addMonthsToKey(value, 1))}
              aria-label="Next month"
            >
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-[1.35rem] leading-none tracking-[-0.02em]">
                {monthLabel(month)}
              </h2>
              {isCurrentMonth && (
                <span className="rounded-full bg-forest-100 px-2 py-0.5 text-[9px] font-bold text-forest-700">
                  This month
                </span>
              )}
            </div>
            <p className="mt-1 text-[10px] font-medium text-muted-foreground">
              {monthly.transactions.length} transaction
              {monthly.transactions.length === 1 ? "" : "s"} ·{" "}
              {monthly.budgets.length} budget{monthly.budgets.length === 1 ? "" : "s"}
            </p>
          </div>
          <div className="ml-auto flex items-center gap-2">
            {!isCurrentMonth && (
              <Button variant="ghost" size="sm" onClick={() => setMonth(currentMonth)}>
                <CalendarDays className="h-3.5 w-3.5" />
                This month
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={() => setTxnOpen(true)}>
              <ReceiptText className="h-3.5 w-3.5" />
              Log something
            </Button>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <MoneyStat
          label="Monthly budget"
          value={hasBudget ? formatCurrency(monthly.budget, currency, { compact: true }) : "Not set"}
          hint={
            monthly.budgets.length
              ? `${monthly.budgets.length} space${monthly.budgets.length === 1 ? "" : "s"} contributing`
              : "No budget set yet"
          }
          icon={Wallet}
          tint="bg-forest-100 text-forest-700"
          progress={100}
          bar="bg-forest-400"
        />
        <MoneyStat
          label="Spent"
          value={formatCurrency(monthly.spent, currency, { compact: true })}
          hint={hasBudget ? `${monthly.progress}% of the month's budget` : "No budget set for this month"}
          icon={ArrowUpRight}
          tint="bg-clay-100 text-clay-700"
          progress={monthly.progress}
          bar={monthly.progress > 90 ? "bg-clay-500" : "bg-clay-400"}
        />
        <MoneyStat
          label={hasBudget ? (monthly.remaining >= 0 ? "Left to spend" : "Over budget") : "Budget remaining"}
          value={
            hasBudget
              ? formatCurrency(Math.abs(monthly.remaining), currency, { compact: true })
              : "Not set"
          }
          hint={
            hasBudget
              ? monthly.remaining >= 0
                ? `${formatCurrency(monthly.remaining, currency, { compact: true })} of breathing room`
                : `${formatCurrency(Math.abs(monthly.remaining), currency, { compact: true })} above your budget`
              : `${formatCurrency(monthly.spent, currency, { compact: true })} spent this month`
          }
          icon={Sparkles}
          tint="bg-ochre-100 text-ochre-700"
          progress={hasBudget ? Math.min(monthly.progress, 100) : 0}
          bar="bg-ochre-400"
        />
        <MoneyStat
          label="Income"
          value={formatCurrency(monthly.income, currency, { compact: true })}
          hint={`${monthly.transactions.filter((item) => item.type === "income").length} incoming entries`}
          icon={ArrowDownLeft}
          tint="bg-sky-100 text-sky-700"
          progress={monthly.income ? 100 : 0}
          bar="bg-sky-400"
        />
      </div>

      <div className="mt-5 grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-5">
          <Card className="p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                  Where it went
                </p>
                <h2 className="mt-1 font-display text-[1.55rem] leading-tight tracking-[-0.02em]">
                  Spending by category
                </h2>
              </div>
              <div className="text-right">
                <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                  Total spent
                </p>
                <p className="mt-0.5 font-display text-2xl leading-none text-forest-950">
                  {formatCurrency(monthly.spent, currency)}
                </p>
              </div>
            </div>

            {monthly.categories.length === 0 ? (
              <div className="mt-4 rounded-2xl border border-dashed border-border bg-cream-50/50 p-6 text-center">
                <span className="mx-auto grid h-10 w-10 place-items-center rounded-xl bg-card text-forest-600 shadow-sm">
                  <TrendingUp className="h-4 w-4" />
                </span>
                <p className="mt-2 text-[12px] font-semibold">A quiet month so far</p>
                <p className="mt-0.5 text-[10px] text-muted-foreground">
                  Log an expense and this will fill in.
                </p>
                <Button variant="outline" size="sm" className="mt-3" onClick={() => setTxnOpen(true)}>
                  <Plus className="h-3.5 w-3.5" />
                  Add an expense
                </Button>
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {monthly.categories.map((category) => {
                  const meta = transactionCategoryMeta(category.category);
                  const share = percent(category.total, Math.max(monthly.spent, 1));
                  return (
                    <div key={category.category} className="flex items-center gap-3">
                      <span
                        className="grid h-8 w-8 shrink-0 place-items-center rounded-xl text-sm"
                        style={{ backgroundColor: `${meta.color}18` }}
                      >
                        {meta.emoji}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-[11px] font-semibold">{meta.label}</span>
                          <span className="shrink-0 text-[11px] font-bold text-forest-950">
                            {formatCurrency(category.total, currency)}
                          </span>
                        </div>
                        <div className="mt-1 flex items-center gap-2">
                          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-cream-200">
                            <div
                              className="h-full rounded-full"
                              style={{ width: `${share}%`, backgroundColor: meta.color }}
                            />
                          </div>
                          <span className="w-8 text-right text-[9px] font-semibold text-muted-foreground">
                            {share}%
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="mt-5 grid grid-cols-2 gap-2 border-t border-border/60 pt-4">
              <div className="rounded-xl bg-cream-50 px-3 py-2">
                <p className="text-[8px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                  Daily average
                </p>
                <p className="mt-0.5 text-[13px] font-bold text-forest-950">
                  {formatCurrency(dailyAverage, currency)}
                </p>
              </div>
              <div className="rounded-xl bg-cream-50 px-3 py-2">
                <p className="text-[8px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                  Biggest expense
                </p>
                <p className="mt-0.5 truncate text-[13px] font-bold text-forest-950">
                  {biggestExpense
                    ? formatCurrency(biggestExpense.amount, currency)
                    : "None yet"}
                </p>
              </div>
            </div>
          </Card>

          <Card className="overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 p-4 sm:px-5">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                  The paper trail
                </p>
                <h2 className="mt-1 font-display text-[1.55rem] leading-tight tracking-[-0.02em]">
                  Transactions
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { value: "all", label: "All" },
                    { value: "expense", label: "Expenses" },
                    { value: "income", label: "Income" },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.value}
                    onClick={() => setFilter(item.value)}
                    className={cn(
                      "rounded-full px-2.5 py-1 text-[10px] font-bold transition-colors",
                      filter === item.value
                        ? "bg-forest-950 text-cream-100"
                        : "bg-cream-100 text-muted-foreground hover:bg-cream-200",
                    )}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="border-b border-border/60 px-4 py-2.5 sm:px-5">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search this month…"
                  className="h-9 border-0 bg-cream-50 pl-9 text-[12px] shadow-none"
                />
              </div>
            </div>

            {filteredTransactions.length === 0 ? (
              <div className="p-6 text-center">
                <span className="mx-auto grid h-11 w-11 place-items-center rounded-2xl bg-forest-100 text-forest-700">
                  <ReceiptText className="h-5 w-5" />
                </span>
                <p className="mt-2.5 font-display text-xl">Nothing here yet</p>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  {search || filter !== "all"
                    ? "Try a different filter or search."
                    : "Log your first transaction for this month."}
                </p>
                <Button size="sm" variant="outline" className="mt-3" onClick={() => setTxnOpen(true)}>
                  <Plus className="h-3.5 w-3.5" />
                  Add a transaction
                </Button>
              </div>
            ) : (
              <div className="divide-y divide-border/60">
                {filteredTransactions.map((transaction) => (
                  <TransactionRow
                    key={transaction.id}
                    transaction={transaction}
                    groupName={
                      scope.type === "all"
                        ? groups.find((group) => group.id === transaction.groupId)?.name
                        : undefined
                    }
                    groupEmoji={
                      scope.type === "all"
                        ? groups.find((group) => group.id === transaction.groupId)?.emoji
                        : undefined
                    }
                    payerName={
                      memberFor(workspace, transaction.paidBy)?.userId === workspace.profile.id
                        ? "You"
                        : memberFor(workspace, transaction.paidBy)?.name ?? "Someone"
                    }
                    payerAvatar={memberFor(workspace, transaction.paidBy)?.avatarUrl}
                    eventTitle={
                      transaction.eventId
                        ? workspace.events.find((event) => event.id === transaction.eventId)?.title
                        : undefined
                    }
                    currency={currency}
                    onDelete={() => setDeleteId(transaction.id)}
                  />
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 px-4 py-2.5 text-[9px] font-semibold text-muted-foreground sm:px-5">
              <span>
                {filteredTransactions.length} shown · {monthly.transactions.length} this month
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Users className="h-3 w-3" />
                Split expenses appear in who-owes-who
              </span>
            </div>
          </Card>
        </div>

        <div className="space-y-4">
          <Card className="relative overflow-hidden bg-forest-950 text-cream-100">
            <div
              className="pointer-events-none absolute inset-0 opacity-70"
              style={{
                backgroundImage:
                  "radial-gradient(circle at 90% 0%, rgba(205,101,69,0.26), transparent 38%), radial-gradient(circle at 0% 100%, rgba(111,154,126,0.22), transparent 45%)",
              }}
            />
            <div className="relative p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-cream-300/50">
                    Settle up
                  </p>
                  <h2 className="mt-1 font-display text-xl leading-tight text-cream-50">
                    Who owes whom
                  </h2>
                </div>
                <span className="grid h-8 w-8 place-items-center rounded-full bg-white/10 text-cream-100">
                  <Users className="h-4 w-4" />
                </span>
              </div>

              <div className="mt-3 rounded-2xl bg-white/[0.06] p-3">
                <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-cream-300/45">
                  Your position
                </p>
                <p className="mt-1 font-display text-2xl leading-none text-cream-50">
                  {position.owed > 0
                    ? `${formatCurrency(position.owed, currency, { compact: true })} owed to you`
                    : position.owes > 0
                      ? `${formatCurrency(position.owes, currency, { compact: true })} you owe`
                      : "All square"}
                </p>
                <p className="mt-1 text-[9px] text-cream-300/45">
                  Based on unsettled splits across {scopeGroups.length}{" "}
                  {scopeGroups.length === 1 ? "space" : "spaces"}
                </p>
              </div>

              <div className="mt-3 space-y-1.5">
                {settlements.length === 0 && (
                  <p className="rounded-xl bg-white/[0.04] px-3 py-3 text-center text-[10px] leading-relaxed text-cream-300/50">
                    No outstanding shared costs. Everyone is square for now.
                  </p>
                )}
                {settlements.slice(0, 6).map((settlement) => (
                  <div
                    key={`${settlement.fromId}-${settlement.toId}-${settlement.amount}`}
                    className="flex items-center gap-2 rounded-xl bg-white/[0.05] px-2.5 py-2"
                  >
                    <UserAvatar
                      name={settlement.fromName}
                      className="h-6 w-6 ring-1 ring-white/10"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[10px] font-semibold text-cream-100">
                        {settlement.fromName} → {settlement.toName}
                      </p>
                      <p className="text-[9px] text-cream-300/45">Shared expense</p>
                    </div>
                    <span className="text-[11px] font-bold text-cream-50">
                      {formatCurrency(settlement.amount, currency, { compact: true })}
                    </span>
                    <button
                      onClick={() => void copyReminder(settlement)}
                      className="rounded-full p-1 text-cream-300/40 transition-colors hover:bg-white/10 hover:text-cream-100"
                      aria-label={`Copy a reminder for ${settlement.fromName}`}
                    >
                      <Copy className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>

              {settlements.length > 6 && (
                <p className="mt-2 text-center text-[9px] text-cream-300/40">
                  +{settlements.length - 6} more settlements
                </p>
              )}
            </div>
          </Card>

          {groupBudgetRows.length > 1 && (
            <Card className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                    By space
                  </p>
                  <h2 className="mt-1 font-display text-xl leading-tight tracking-[-0.02em]">
                    Budget health
                  </h2>
                </div>
                <Button variant="ghost" size="icon-sm" onClick={() => openBudget()}>
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              <div className="mt-3 space-y-2.5">
                {groupBudgetRows.map(({ group, budget, spent, progress }) => {
                  const color = groupColorMeta(group.color);
                  return (
                    <button
                      key={group.id}
                      onClick={() => openBudget(group.id)}
                      className="w-full rounded-xl border border-border/60 px-2.5 py-2 text-left transition-colors hover:border-forest-300 hover:bg-cream-50"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className="grid h-6 w-6 place-items-center rounded-lg text-[11px]"
                          style={{ backgroundColor: color.soft }}
                        >
                          {group.emoji}
                        </span>
                        <span className="min-w-0 flex-1 truncate text-[11px] font-semibold">
                          {group.name}
                        </span>
                        <span className="text-[10px] font-bold text-muted-foreground">
                          {budget
                            ? `${formatCurrency(spent, currency, { compact: true })} / ${formatCurrency(budget, currency, { compact: true })}`
                            : "Set budget"}
                        </span>
                      </div>
                      <Progress
                        value={budget ? progress : 0}
                        className="mt-1.5 h-1 bg-cream-200"
                        aria-label={`${group.name} budget used`}
                      />
                    </button>
                  );
                })}
              </div>
            </Card>
          )}

          <Card className="p-4">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
              Month notes
            </p>
            <h2 className="mt-1 font-display text-xl leading-tight tracking-[-0.02em]">
              A little perspective
            </h2>
            <div className="mt-3 space-y-2">
              <InsightRow
                label="Top category"
                value={topCategory ? transactionCategoryMeta(topCategory.category).label : "—"}
                detail={
                  topCategory
                    ? `${formatCurrency(topCategory.total, currency)} · ${percent(
                        topCategory.total,
                        Math.max(monthly.spent, 1),
                      )}% of spend`
                    : "No expenses yet"
                }
              />
              <InsightRow
                label={isFutureMonth ? "Scheduled daily avg." : "Daily average"}
                value={formatCurrency(dailyAverage, currency)}
                detail={
                  isFutureMonth
                    ? `Across all ${daysInMonth} days`
                    : `Across ${elapsedDays} day${elapsedDays === 1 ? "" : "s"}`
                }
              />
              <InsightRow
                label="Budget pace"
                value={
                  isFutureMonth
                    ? "Not started"
                    : hasBudget
                      ? monthly.progress > percent(elapsedDays, daysInMonth) + 10
                        ? "A little fast"
                        : "On track"
                      : "No budget"
                }
                detail={
                  isFutureMonth
                    ? "This month has not started"
                    : hasBudget
                      ? `${monthly.progress}% used, ${percent(elapsedDays, daysInMonth)}% of the month gone`
                      : "Set one to track your pace"
                }
              />
            </div>
            <Button
              variant="outline"
              size="sm"
              className="mt-3 w-full"
              onClick={() => openBudget()}
            >
              <Wallet className="h-3.5 w-3.5" />
              {monthly.budgets.length ? "Adjust budget" : "Set a budget"}
            </Button>
          </Card>
        </div>
      </div>

      <TransactionDialog
        open={txnOpen}
        onOpenChange={setTxnOpen}
        defaultGroupId={activeGroup?.id ?? defaultBudgetGroup}
        month={month}
      />
      <BudgetDialog
        open={budgetOpen}
        onOpenChange={setBudgetOpen}
        month={month}
        defaultGroupId={budgetGroupId ?? defaultBudgetGroup}
      />
      <ConfirmDialog
        open={Boolean(deleteId)}
        onOpenChange={(open) => {
          if (!open) setDeleteId(null);
        }}
        title="Delete this transaction?"
        description={`“${deleteTarget?.description ?? "This transaction"}” will be removed, along with its split. This can't be undone.`}
        confirmLabel="Delete transaction"
        pending={deleteTransaction.isPending}
        onConfirm={handleDelete}
      />
    </div>
  );
}

function MoneyStat({
  label,
  value,
  hint,
  icon: Icon,
  tint,
  progress,
  bar,
}: {
  label: string;
  value: string;
  hint: string;
  icon: React.ElementType;
  tint: string;
  progress: number;
  bar: string;
}) {
  return (
    <Card className="p-4 sm:p-5">
      <div className={cn("grid h-9 w-9 place-items-center rounded-xl", tint)}>
        <Icon className="h-4 w-4" />
      </div>
      <p className="mt-4 text-[9px] font-bold uppercase tracking-[0.16em] text-muted-foreground">
        {label}
      </p>
      <p className="mt-1 font-display text-[1.65rem] leading-none tracking-[-0.03em] text-forest-950 sm:text-3xl">
        {value}
      </p>
      <p className="mt-1.5 line-clamp-1 text-[10px] font-medium text-muted-foreground">{hint}</p>
      <div className="mt-3 h-1 overflow-hidden rounded-full bg-cream-200">
        <div
          className={cn("h-full rounded-full", bar)}
          style={{ width: `${Math.min(Math.max(progress, 0), 100)}%` }}
        />
      </div>
    </Card>
  );
}

function TransactionRow({
  transaction,
  groupName,
  groupEmoji,
  payerName,
  payerAvatar,
  eventTitle,
  currency,
  onDelete,
}: {
  transaction: Transaction;
  groupName?: string;
  groupEmoji?: string;
  payerName: string;
  payerAvatar?: string | null;
  eventTitle?: string;
  currency: string;
  onDelete: () => void;
}) {
  const meta = transactionCategoryMeta(transaction.category);
  const date = parseDate(transaction.date);
  const splitCount = transaction.splitAmong.length;
  const isIncome = transaction.type === "income";

  return (
    <div className="group/row flex items-center gap-3 px-4 py-3 transition-colors hover:bg-cream-50/70 sm:px-5">
      <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-cream-100 text-center">
        <span className="text-[8px] font-bold uppercase leading-none text-muted-foreground">
          {format(date, "MMM")}
        </span>
        <span className="-mt-0.5 font-display text-base leading-none text-forest-900">
          {format(date, "d")}
        </span>
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <span className="truncate text-[12px] font-semibold">{transaction.description}</span>
          {groupName && (
            <span className="rounded-full bg-cream-100 px-1.5 py-0.5 text-[8px] font-bold text-muted-foreground">
              {groupEmoji} {groupName}
            </span>
          )}
        </div>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[9px] font-medium text-muted-foreground">
          <span>
            {meta.emoji} {meta.label}
          </span>
          <span>·</span>
          <span className="inline-flex items-center gap-1">
            <UserAvatar name={payerName} src={payerAvatar} className="h-3.5 w-3.5" />
            {payerName} paid
          </span>
          {splitCount > 1 && (
            <>
              <span>·</span>
              <span className="inline-flex items-center gap-1">
                <Users className="h-2.5 w-2.5" />
                split {splitCount} ways
              </span>
            </>
          )}
          {eventTitle && (
            <>
              <span>·</span>
              <span className="truncate">{eventTitle}</span>
            </>
          )}
        </div>
      </div>

      <span
        className={cn(
          "shrink-0 text-[12px] font-bold",
          isIncome ? "text-forest-700" : "text-forest-950",
        )}
      >
        {isIncome ? "+" : "−"}
        {formatCurrency(transaction.amount, transaction.currency || currency)}
      </span>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon-sm"
            className="h-7 w-7 text-muted-foreground opacity-100 focus-visible:opacity-100 group-focus-within/row:opacity-100 sm:opacity-0 sm:group-hover/row:opacity-100"
            aria-label={`Actions for ${transaction.description}`}
          >
            <MoreHorizontal className="h-3.5 w-3.5" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem
            onSelect={onDelete}
            className="text-clay-700 focus:text-clay-700"
          >
            <Trash2 className="h-4 w-4" />
            Delete transaction
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

function InsightRow({
  label,
  value,
  detail,
}: {
  label: string;
  value: string;
  detail: string;
}) {
  return (
    <div className="rounded-xl bg-cream-50 px-3 py-2">
      <p className="text-[8px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
        {label}
      </p>
      <p className="mt-0.5 text-[12px] font-bold text-forest-950">{value}</p>
      <p className="text-[9px] text-muted-foreground">{detail}</p>
    </div>
  );
}

function FinancesSkeleton() {
  return (
    <div>
      <div className="space-y-3 pb-6">
        <Skeleton className="h-3 w-36" />
        <Skeleton className="h-10 w-[440px] max-w-full" />
        <Skeleton className="h-4 w-full max-w-xl" />
      </div>
      <Skeleton className="mb-4 h-[86px] rounded-3xl" />
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {[0, 1, 2, 3].map((item) => (
          <Skeleton key={item} className="h-[160px] rounded-3xl" />
        ))}
      </div>
      <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-5">
          <Skeleton className="h-[380px] rounded-3xl" />
          <Skeleton className="h-[420px] rounded-3xl" />
        </div>
        <div className="space-y-4">
          <Skeleton className="h-[360px] rounded-3xl" />
          <Skeleton className="h-[260px] rounded-3xl" />
        </div>
      </div>
    </div>
  );
}
