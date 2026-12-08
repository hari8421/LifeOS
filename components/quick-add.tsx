"use client";

import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  CalendarPlus,
  Loader2,
  Plus,
  ShoppingBasket,
  UtensilsCrossed,
  Wallet,
} from "lucide-react";
import { todayISO } from "@/lib/dates";
import { currencySymbol } from "@/lib/currency";
import {
  EVENT_TYPES,
  MEAL_TYPES,
  SHOPPING_CATEGORIES,
  TRANSACTION_CATEGORIES,
} from "@/lib/meta";
import { useScope } from "@/lib/scope-context";
import type {
  EventType,
  MealType,
  ShoppingCategory,
  TransactionCategory,
} from "@/lib/types";
import {
  useAddItem,
  useSaveEvent,
  useSaveMealPlan,
  useSaveTransaction,
} from "@/lib/workspace-hooks";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { Textarea } from "./ui/textarea";

export type QuickAddTab = "expense" | "item" | "meal" | "event";

interface QuickAddContextValue {
  openQuickAdd: (tab?: QuickAddTab) => void;
}

const QuickAddContext = React.createContext<QuickAddContextValue | null>(null);

export function useQuickAdd() {
  const context = React.useContext(QuickAddContext);
  if (!context) throw new Error("useQuickAdd must be used inside QuickAddProvider");
  return context;
}

export function QuickAddProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = React.useState(false);
  const [tab, setTab] = React.useState<QuickAddTab>("expense");

  const openQuickAdd = React.useCallback((nextTab: QuickAddTab = "expense") => {
    setTab(nextTab);
    setOpen(true);
  }, []);

  React.useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.tagName === "SELECT" ||
        target?.isContentEditable
      ) {
        return;
      }
      if (event.key.toLowerCase() === "q") {
        event.preventDefault();
        openQuickAdd("expense");
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [openQuickAdd]);

  return (
    <QuickAddContext.Provider value={{ openQuickAdd }}>
      {children}
      <QuickAddDialog open={open} onOpenChange={setOpen} tab={tab} onTabChange={setTab} />
      <button
        onClick={() => openQuickAdd(tab)}
        className="group fixed bottom-[calc(5.5rem+env(safe-area-inset-bottom))] right-4 z-40 flex h-14 items-center gap-2 rounded-full bg-primary px-4 text-primary-foreground shadow-lift transition-all hover:-translate-y-0.5 hover:bg-forest-700 hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 active:translate-y-0 md:bottom-8 md:right-8"
        aria-label="Quick add"
      >
        <span className="absolute inset-0 -z-10 rounded-full bg-primary/25 blur-md" />
        <Plus className="h-5 w-5" />
        <span className="hidden text-[13px] font-bold md:inline">Quick add</span>
      </button>
    </QuickAddContext.Provider>
  );
}

const TAB_META: { value: QuickAddTab; label: string; icon: React.ElementType }[] = [
  { value: "expense", label: "Expense", icon: Wallet },
  { value: "item", label: "List item", icon: ShoppingBasket },
  { value: "meal", label: "Meal", icon: UtensilsCrossed },
  { value: "event", label: "Event", icon: CalendarPlus },
];

function QuickAddDialog({
  open,
  onOpenChange,
  tab,
  onTabChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tab: QuickAddTab;
  onTabChange: (tab: QuickAddTab) => void;
}) {
  const { groups, activeGroup, personalGroup, workspace } = useScope();
  const currency = workspace?.profile.currency ?? "INR";
  const addItem = useAddItem();
  const saveMeal = useSaveMealPlan();
  const saveEvent = useSaveEvent();
  const saveTransaction = useSaveTransaction();

  const defaultGroupId =
    activeGroup?.id ?? personalGroup?.id ?? groups.find((group) => !group.isPersonal)?.id ?? groups[0]?.id ?? "";

  const [groupId, setGroupId] = React.useState(defaultGroupId);
  const [date, setDate] = React.useState(todayISO());
  const [amount, setAmount] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [expenseCategory, setExpenseCategory] = React.useState<TransactionCategory>("food");
  const [paidBy, setPaidBy] = React.useState("");
  const [listId, setListId] = React.useState("");
  const [itemName, setItemName] = React.useState("");
  const [itemCategory, setItemCategory] = React.useState<ShoppingCategory>("produce");
  const [quantity, setQuantity] = React.useState("");
  const [assignedTo, setAssignedTo] = React.useState("unassigned");
  const [mealType, setMealType] = React.useState<MealType>("dinner");
  const [mealTitle, setMealTitle] = React.useState("");
  const [ingredients, setIngredients] = React.useState("");
  const [eventTitle, setEventTitle] = React.useState("");
  const [eventType, setEventType] = React.useState<EventType>("function");
  const [eventBudget, setEventBudget] = React.useState("");
  const [eventLocation, setEventLocation] = React.useState("");

  const groupLists = React.useMemo(
    () => (workspace?.lists ?? []).filter((list) => list.groupId === groupId),
    [groupId, workspace?.lists],
  );
  const groupMembers = React.useMemo(
    () =>
      (workspace?.members ?? []).filter(
        (member) => member.groupId === groupId && member.status === "active" && member.userId,
      ),
    [groupId, workspace?.members],
  );
  const currentUserId = workspace?.profile.id ?? "";

  React.useEffect(() => {
    if (!open) return;
    setGroupId(defaultGroupId);
    setDate(todayISO());
    setAmount("");
    setDescription("");
    setExpenseCategory("food");
    setItemName("");
    setItemCategory("produce");
    setQuantity("");
    setAssignedTo("unassigned");
    setMealType("dinner");
    setMealTitle("");
    setIngredients("");
    setEventTitle("");
    setEventType("function");
    setEventBudget("");
    setEventLocation("");
    setPaidBy(currentUserId);
  }, [open, defaultGroupId, currentUserId]);

  React.useEffect(() => {
    if (!open) return;
    if (!groupLists.some((list) => list.id === listId)) {
      const nextList = groupLists[0];
      setListId(nextList?.id ?? "");
      if (nextList?.kind === "todo") setItemCategory("other");
    }
    if (assignedTo !== "unassigned" && !groupMembers.some((member) => member.userId === assignedTo)) {
      setAssignedTo("unassigned");
    }
    if (!groupMembers.some((member) => member.userId === paidBy)) {
      setPaidBy(
        groupMembers.find((member) => member.userId === currentUserId)?.userId ??
          groupMembers[0]?.userId ??
          "",
      );
    }
  }, [open, groupId, groupLists, groupMembers, listId, assignedTo, paidBy, currentUserId]);

  const selectedList = groupLists.find((list) => list.id === listId);
  const selectedEventType = EVENT_TYPES.find((item) => item.value === eventType) ?? EVENT_TYPES[0];
  const pending =
    addItem.isPending || saveMeal.isPending || saveEvent.isPending || saveTransaction.isPending;

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!groupId) return;

    try {
      if (tab === "expense") {
        if (!description.trim() || !Number(amount)) return;
        await saveTransaction.mutateAsync({
          groupId,
          type: "expense",
          amount: Number(amount),
          category: expenseCategory,
          description: description.trim(),
          date,
          paidBy,
          splitAmong: [],
        });
        onOpenChange(false);
        return;
      }

      if (tab === "item") {
        if (!listId || !itemName.trim()) return;
        await addItem.mutateAsync({
          listId,
          name: itemName.trim(),
          category: itemCategory,
          quantity: quantity.trim() || undefined,
          assignedTo: assignedTo === "unassigned" ? null : assignedTo,
        });
        onOpenChange(false);
        return;
      }

      if (tab === "meal") {
        if (!mealTitle.trim()) return;
        const conflict = workspace?.mealPlans.find(
          (existing) =>
            existing.groupId === groupId &&
            existing.date === date &&
            existing.mealType === mealType,
        );
        if (conflict) {
          toast.error("That meal slot is already planned", {
            description: `${conflict.title} is already scheduled. Edit it from the meal planner instead.`,
          });
          return;
        }
        await saveMeal.mutateAsync({
          groupId,
          date,
          mealType,
          title: mealTitle.trim(),
          emoji: "🍽️",
          ingredients: ingredients
            .split(/[\n,]/)
            .map((item) => item.trim())
            .filter(Boolean),
        });
        onOpenChange(false);
        return;
      }

      if (!eventTitle.trim()) return;
      await saveEvent.mutateAsync({
        groupId,
        title: eventTitle.trim(),
        type: eventType,
        date,
        location: eventLocation.trim() || undefined,
        budget: eventBudget ? Number(eventBudget) : null,
        emoji: selectedEventType.emoji,
      });
      onOpenChange(false);
    } catch {
      // The mutation hook shows the error and preserves the entered values.
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Quick add</DialogTitle>
          <DialogDescription>
            Capture it now, organise it later. Everything lands in the space you choose.
          </DialogDescription>
        </DialogHeader>

        <Tabs value={tab} onValueChange={(value) => onTabChange(value as QuickAddTab)}>
          <TabsList className="grid w-full grid-cols-4">
            {TAB_META.map((item) => (
              <TabsTrigger key={item.value} value={item.value} className="gap-1.5 px-2 text-[11px] sm:text-xs">
                <item.icon className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{item.label}</span>
                <span className="sm:hidden">{item.label.split(" ")[0]}</span>
              </TabsTrigger>
            ))}
          </TabsList>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div className={cn("grid gap-3", tab !== "item" && "sm:grid-cols-[1fr_170px]")}>
              <div className="space-y-2">
                <Label>Space</Label>
                <Select value={groupId} onValueChange={setGroupId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a space" />
                  </SelectTrigger>
                  <SelectContent>
                    {groups.map((group) => (
                      <SelectItem key={group.id} value={group.id}>
                        {group.emoji} {group.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {tab !== "item" && (
                <div className="space-y-2">
                  <Label htmlFor="quick-date">Date</Label>
                  <Input
                    id="quick-date"
                    type="date"
                    value={date}
                    onChange={(event) => setDate(event.target.value)}
                    required
                  />
                </div>
              )}
            </div>

            <TabsContent value="expense" className="mt-0 space-y-4">
              <div className="grid gap-3 sm:grid-cols-[1fr_150px]">
                <div className="space-y-2">
                  <Label htmlFor="quick-expense-desc">What was it for?</Label>
                  <Input
                    id="quick-expense-desc"
                    placeholder="Dinner, groceries, fuel…"
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
                    required={tab === "expense"}
                    autoFocus
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="quick-amount">Amount ({currencySymbol(currency)})</Label>
                  <Input
                    id="quick-amount"
                    type="number"
                    inputMode="decimal"
                    min="0.01"
                    step="0.01"
                    placeholder="0"
                    value={amount}
                    onChange={(event) => setAmount(event.target.value)}
                    required={tab === "expense"}
                  />
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Category</Label>
                  <Select
                    value={expenseCategory}
                    onValueChange={(value) => setExpenseCategory(value as TransactionCategory)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {TRANSACTION_CATEGORIES.map((category) => (
                        <SelectItem key={category.value} value={category.value}>
                          {category.emoji} {category.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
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
              </div>
            </TabsContent>

            <TabsContent value="item" className="mt-0 space-y-4">
              {groupLists.length === 0 && (
                <div className="rounded-xl border border-dashed border-border bg-cream-50 p-3 text-xs text-muted-foreground">
                  This space has no lists yet.{" "}
                  <Link
                    href="/shopping/"
                    onClick={() => onOpenChange(false)}
                    className="font-semibold text-forest-700 underline underline-offset-2"
                  >
                    Create a list first
                  </Link>
                  .
                </div>
              )}
              <div className="space-y-2">
                <Label>List</Label>
                <Select
                  value={listId}
                  onValueChange={(value) => {
                    setListId(value);
                    const list = groupLists.find((item) => item.id === value);
                    if (list?.kind === "todo") setItemCategory("other");
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a list" />
                  </SelectTrigger>
                  <SelectContent>
                    {groupLists.map((list) => (
                      <SelectItem key={list.id} value={list.id}>
                        {list.emoji} {list.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-3 sm:grid-cols-[1fr_110px]">
                <div className="space-y-2">
                  <Label htmlFor="quick-item">Item</Label>
                  <Input
                    id="quick-item"
                    placeholder={selectedList?.kind === "todo" ? "Call the plumber" : "Paneer"}
                    value={itemName}
                    onChange={(event) => setItemName(event.target.value)}
                    required={tab === "item"}
                    autoFocus
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="quick-qty">Quantity</Label>
                  <Input
                    id="quick-qty"
                    placeholder="500 g"
                    value={quantity}
                    onChange={(event) => setQuantity(event.target.value)}
                  />
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Category</Label>
                  <Select
                    value={itemCategory}
                    onValueChange={(value) => setItemCategory(value as ShoppingCategory)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {SHOPPING_CATEGORIES.map((category) => (
                        <SelectItem key={category.value} value={category.value}>
                          {category.emoji} {category.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Assigned to</Label>
                  <Select value={assignedTo} onValueChange={setAssignedTo}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="unassigned">Anyone</SelectItem>
                      {groupMembers.map((member) => (
                        <SelectItem key={member.id} value={member.userId!}>
                          {member.userId === currentUserId ? "Me" : member.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="meal" className="mt-0 space-y-4">
              <div className="grid gap-3 sm:grid-cols-[1fr_170px]">
                <div className="space-y-2">
                  <Label htmlFor="quick-meal">What&apos;s cooking?</Label>
                  <Input
                    id="quick-meal"
                    placeholder="Paneer bhurji"
                    value={mealTitle}
                    onChange={(event) => setMealTitle(event.target.value)}
                    required={tab === "meal"}
                    autoFocus
                  />
                </div>
                <div className="space-y-2">
                  <Label>Meal</Label>
                  <Select value={mealType} onValueChange={(value) => setMealType(value as MealType)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {MEAL_TYPES.map((meal) => (
                        <SelectItem key={meal.value} value={meal.value}>
                          {meal.emoji} {meal.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="quick-ingredients">Ingredients</Label>
                <Textarea
                  id="quick-ingredients"
                  placeholder="Paneer, onion, tomato, capsicum…"
                  value={ingredients}
                  onChange={(event) => setIngredients(event.target.value)}
                  className="min-h-[80px]"
                />
                <p className="text-[10px] text-muted-foreground">
                  Separate ingredients with commas. You can send them to the grocery list later.
                </p>
              </div>
            </TabsContent>

            <TabsContent value="event" className="mt-0 space-y-4">
              <div className="grid gap-3 sm:grid-cols-[1fr_170px]">
                <div className="space-y-2">
                  <Label htmlFor="quick-event">Event name</Label>
                  <Input
                    id="quick-event"
                    placeholder="Rohan's birthday"
                    value={eventTitle}
                    onChange={(event) => setEventTitle(event.target.value)}
                    required={tab === "event"}
                    autoFocus
                  />
                </div>
                <div className="space-y-2">
                  <Label>Type</Label>
                  <Select
                    value={eventType}
                    onValueChange={(value) => setEventType(value as EventType)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {EVENT_TYPES.map((type) => (
                        <SelectItem key={type.value} value={type.value}>
                          {type.emoji} {type.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="quick-event-location">Location</Label>
                  <Input
                    id="quick-event-location"
                    placeholder="Home, Pune, Goa…"
                    value={eventLocation}
                    onChange={(event) => setEventLocation(event.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="quick-event-budget">
                    Budget ({currencySymbol(currency)})
                  </Label>
                  <Input
                    id="quick-event-budget"
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="Optional"
                    value={eventBudget}
                    onChange={(event) => setEventBudget(event.target.value)}
                  />
                </div>
              </div>
            </TabsContent>

            <DialogFooter className="pt-2">
              <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={pending || !groupId || (tab === "item" && !listId)}
              >
                {pending && <Loader2 className="h-4 w-4 animate-spin" />}
                {tab === "expense"
                  ? "Log expense"
                  : tab === "item"
                    ? "Add item"
                    : tab === "meal"
                      ? "Plan meal"
                      : "Add event"}
              </Button>
            </DialogFooter>
          </form>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
