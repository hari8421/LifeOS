"use client";

import * as React from "react";
import { ArrowDownLeft, ArrowUpRight, Loader2, Users, Wallet } from "lucide-react";
import { currencySymbol, formatCurrency } from "@/lib/currency";
import { todayISO } from "@/lib/dates";
import { TRANSACTION_CATEGORIES, transactionCategoryMeta } from "@/lib/meta";
import { useScope } from "@/lib/scope-context";
import type { TransactionCategory, TransactionType } from "@/lib/types";
import { useSaveTransaction, useSetBudget } from "@/lib/workspace-hooks";
import { cn } from "@/lib/utils";
import { UserAvatar } from "../user-avatar";
import { Button } from "../ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";

export function TransactionDialog({
  open,
  onOpenChange,
  defaultGroupId,
  initialType = "expense",
  initialEventId,
  month,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultGroupId?: string;
  initialType?: TransactionType;
  initialEventId?: string;
  month?: string;
}) {
  const { workspace, groups, activeGroup, personalGroup } = useScope();
  const saveTransaction = useSaveTransaction();

  const fallbackGroupId =
    defaultGroupId ??
    activeGroup?.id ??
    personalGroup?.id ??
    groups.find((group) => !group.isPersonal)?.id ??
    groups[0]?.id ??
    "";

  const [type, setType] = React.useState<TransactionType>(initialType);
  const [groupId, setGroupId] = React.useState(fallbackGroupId);
  const [amount, setAmount] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [category, setCategory] = React.useState<TransactionCategory>("food");
  const [date, setDate] = React.useState(todayISO());
  const [paidBy, setPaidBy] = React.useState("");
  const [splitAmong, setSplitAmong] = React.useState<string[]>([]);
  const [eventId, setEventId] = React.useState(initialEventId ?? "none");

  const group = groups.find((entry) => entry.id === groupId);
  const currency = workspace?.profile.currency ?? "INR";
  const currentUserId = workspace?.profile.id ?? "";

  const groupMembers = React.useMemo(
    () =>
      (workspace?.members ?? []).filter(
        (member) =>
          member.groupId === groupId &&
          member.status === "active" &&
          Boolean(member.userId),
      ),
    [workspace?.members, groupId],
  );

  const groupEvents = React.useMemo(
    () => (workspace?.events ?? []).filter((event) => event.groupId === groupId),
    [workspace?.events, groupId],
  );

  React.useEffect(() => {
    if (!open) return;
    setType(initialType);
    setGroupId(fallbackGroupId);
    setAmount("");
    setDescription("");
    setCategory(initialType === "income" ? "other" : "food");
    setDate(
      month && month === todayISO().slice(0, 7)
        ? todayISO()
        : month
          ? `${month}-01`
          : todayISO(),
    );
    setEventId(initialEventId ?? "none");
  }, [open, initialType, initialEventId, fallbackGroupId, month]);

  React.useEffect(() => {
    if (!open) return;
    const ids = groupMembers.map((member) => member.userId!).filter(Boolean);
    setPaidBy(ids.includes(currentUserId) ? currentUserId : ids[0] ?? "");
    setSplitAmong(ids);
  }, [open, groupId, groupMembers, currentUserId]);

  React.useEffect(() => {
    if (!open) return;
    if (eventId !== "none" && !groupEvents.some((event) => event.id === eventId)) {
      setEventId("none");
    }
  }, [open, groupId, groupEvents, eventId]);

  const perHead =
    type === "expense" && splitAmong.length
      ? Math.round((Number(amount) / splitAmong.length) * 100) / 100
      : 0;
  const valid =
    Number(amount) > 0 && description.trim().length > 0 && Boolean(groupId) && Boolean(paidBy);

  function toggleSplit(userId: string) {
    setSplitAmong((current) =>
      current.includes(userId)
        ? current.filter((id) => id !== userId)
        : [...current, userId],
    );
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!valid) return;
    await saveTransaction.mutateAsync({
      groupId,
      type,
      amount: Number(amount),
      category,
      description: description.trim(),
      date,
      paidBy,
      splitAmong: type === "expense" ? splitAmong : [],
      eventId: eventId === "none" ? null : eventId,
    });
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Add a transaction</DialogTitle>
          <DialogDescription>
            Log what moved, who paid and who shared it. Everything stays inside the
            space you choose.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-1">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setType("expense");
                setCategory("food");
              }}
              className={cn(
                "flex items-center gap-2 rounded-2xl border p-3 text-left transition-all",
                type === "expense"
                  ? "border-clay-300 bg-clay-50 shadow-sm"
                  : "border-border bg-card hover:border-clay-200",
              )}
            >
              <span className="grid h-8 w-8 place-items-center rounded-xl bg-clay-100 text-clay-700">
                <ArrowUpRight className="h-4 w-4" />
              </span>
              <span>
                <span className="block text-[12px] font-bold">Expense</span>
                <span className="block text-[9px] text-muted-foreground">Money out</span>
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                setType("income");
                setCategory("other");
              }}
              className={cn(
                "flex items-center gap-2 rounded-2xl border p-3 text-left transition-all",
                type === "income"
                  ? "border-forest-300 bg-forest-50 shadow-sm"
                  : "border-border bg-card hover:border-forest-200",
              )}
            >
              <span className="grid h-8 w-8 place-items-center rounded-xl bg-forest-100 text-forest-700">
                <ArrowDownLeft className="h-4 w-4" />
              </span>
              <span>
                <span className="block text-[12px] font-bold">Income</span>
                <span className="block text-[9px] text-muted-foreground">Money in</span>
              </span>
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-[1fr_150px]">
            <div className="space-y-2">
              <Label htmlFor="txn-description">Description</Label>
              <Input
                id="txn-description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder={type === "expense" ? "Sunday brunch, fuel, electricity…" : "Salary, refund, gift…"}
                autoFocus
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="txn-amount">Amount</Label>
              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-muted-foreground">
                  {currencySymbol(currency)}
                </span>
                <Input
                  id="txn-amount"
                  type="number"
                  inputMode="decimal"
                  min="0.01"
                  step="0.01"
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                  className="pl-9"
                  placeholder="0"
                  required
                />
              </div>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-2">
              <Label>Category</Label>
              <Select
                value={category}
                onValueChange={(value) => setCategory(value as TransactionCategory)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TRANSACTION_CATEGORIES.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.emoji} {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Date</Label>
              <Input
                type="date"
                value={date}
                onChange={(event) => setDate(event.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label>Space</Label>
              <Select value={groupId} onValueChange={setGroupId}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose" />
                </SelectTrigger>
                <SelectContent>
                  {groups.map((item) => (
                    <SelectItem key={item.id} value={item.id}>
                      {item.emoji} {item.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Paid by</Label>
              <Select value={paidBy} onValueChange={setPaidBy}>
                <SelectTrigger>
                  <SelectValue placeholder="Who paid?" />
                </SelectTrigger>
                <SelectContent>
                  {groupMembers.map((member) => (
                    <SelectItem key={member.id} value={member.userId!}>
                      {member.userId === currentUserId ? "You" : member.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Link to an event (optional)</Label>
              <Select value={eventId} onValueChange={setEventId}>
                <SelectTrigger>
                  <SelectValue placeholder="No event" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No event</SelectItem>
                  {groupEvents.map((event) => (
                    <SelectItem key={event.id} value={event.id}>
                      {event.emoji} {event.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {type === "expense" && (
            <div className="space-y-2 rounded-2xl border border-border bg-cream-50/60 p-3">
              <div className="flex items-center justify-between">
                <Label className="flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5" />
                  Split with
                </Label>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setSplitAmong(groupMembers.map((member) => member.userId!))}
                    className="rounded-full px-2 py-1 text-[9px] font-bold text-forest-700 hover:bg-forest-100"
                  >
                    Everyone
                  </button>
                  <button
                    type="button"
                    onClick={() => setSplitAmong([])}
                    className="rounded-full px-2 py-1 text-[9px] font-bold text-muted-foreground hover:bg-cream-200"
                  >
                    No split
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {groupMembers.map((member) => {
                  const selected = splitAmong.includes(member.userId!);
                  return (
                    <button
                      key={member.id}
                      type="button"
                      onClick={() => toggleSplit(member.userId!)}
                      className={cn(
                        "flex items-center gap-1.5 rounded-full border py-1 pl-1 pr-2.5 text-[10px] font-semibold transition-all",
                        selected
                          ? "border-forest-400 bg-card text-forest-900 shadow-sm"
                          : "border-transparent bg-cream-200/60 text-muted-foreground",
                      )}
                    >
                      <UserAvatar
                        name={member.name}
                        src={member.avatarUrl}
                        className="h-5 w-5"
                      />
                      {member.userId === currentUserId ? "You" : member.name.split(" ")[0]}
                      {selected && <span className="text-forest-600">✓</span>}
                    </button>
                  );
                })}
              </div>
              <p className="text-[10px] text-muted-foreground">
                {splitAmong.length
                  ? `About ${formatCurrency(perHead, currency, { decimals: true })} per person${
                      splitAmong.length === 1 ? "" : ` across ${splitAmong.length} people`
                    }.`
                  : "No split — this will be logged as a personal expense."}
              </p>
            </div>
          )}

          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saveTransaction.isPending || !valid}>
              {saveTransaction.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Wallet className="h-4 w-4" />
              )}
              Save transaction
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function BudgetDialog({
  open,
  onOpenChange,
  month,
  defaultGroupId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  month: string;
  defaultGroupId?: string;
}) {
  const { workspace, groups, activeGroup, personalGroup } = useScope();
  const setBudget = useSetBudget();

  const fallbackGroupId =
    defaultGroupId ??
    activeGroup?.id ??
    personalGroup?.id ??
    groups.find((group) => !group.isPersonal)?.id ??
    groups[0]?.id ??
    "";

  const [groupId, setGroupId] = React.useState(fallbackGroupId);
  const [amount, setAmount] = React.useState("");

  React.useEffect(() => {
    if (!open) return;
    setGroupId(fallbackGroupId);
    const existing = (workspace?.budgets ?? []).find(
      (budget) => budget.groupId === fallbackGroupId && budget.month.slice(0, 7) === month.slice(0, 7),
    );
    setAmount(existing ? String(existing.amount) : "");
  }, [open, fallbackGroupId, month, workspace?.budgets]);

  const existing = (workspace?.budgets ?? []).find(
    (budget) => budget.groupId === groupId && budget.month.slice(0, 7) === month.slice(0, 7),
  );

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!groupId || !amount || Number(amount) < 0) return;
    try {
      await setBudget.mutateAsync({ groupId, month, amount: Number(amount) });
      onOpenChange(false);
    } catch {
      // The mutation hook shows the error and preserves the entered amount.
    }
  }

  const group = groups.find((entry) => entry.id === groupId);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Set a monthly budget</DialogTitle>
          <DialogDescription>
            A gentle ceiling for the month. You can change it any time.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-1">
          <div className="space-y-2">
            <Label>Space</Label>
            <Select
              value={groupId}
              onValueChange={(value) => {
                setGroupId(value);
                const found = (workspace?.budgets ?? []).find(
                  (budget) => budget.groupId === value && budget.month.slice(0, 7) === month.slice(0, 7),
                );
                setAmount(found ? String(found.amount) : "");
              }}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {groups.map((item) => (
                  <SelectItem key={item.id} value={item.id}>
                    {item.emoji} {item.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="budget-amount">Budget for {month}</Label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-muted-foreground">
                {currencySymbol(workspace?.profile.currency ?? "INR")}
              </span>
              <Input
                id="budget-amount"
                type="number"
                inputMode="decimal"
                min="0"
                step="100"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                className="pl-9"
                placeholder="25,000"
                autoFocus
                required
              />
            </div>
            <p className="text-[10px] text-muted-foreground">
              {existing
                ? `Currently ${formatCurrency(existing.amount, workspace?.profile.currency)} for ${group?.name}.`
                : `No budget set for ${group?.name} yet.`}
            </p>
          </div>

          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={setBudget.isPending || !amount || Number(amount) < 0}
            >
              {setBudget.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              Save budget
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
