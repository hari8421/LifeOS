"use client";

import * as React from "react";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  CalendarDays,
  ChevronRight,
  CirclePlus,
  Loader2,
  MoreHorizontal,
  Plus,
  ShoppingBasket,
  Sparkles,
  Trash2,
  UtensilsCrossed,
} from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { EmptyState } from "@/components/empty-state";
import { MealDialog, TemplateDialog, type MealDialogTarget } from "@/components/meals/meal-dialog";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import {
  addDays,
  format,
  formatLongDate,
  iso,
  parseDate,
  todayISO,
  weekDates,
  weekRangeLabel,
} from "@/lib/dates";
import { groupColorMeta, MEAL_TYPES, mealTypeMeta } from "@/lib/meta";
import { useScope } from "@/lib/scope-context";
import type { MealPlan, MealTemplate, MealType } from "@/lib/types";
import {
  useDeleteMealTemplate,
  useSendIngredients,
  useWorkspaceQuery,
} from "@/lib/workspace-hooks";
import { cn } from "@/lib/utils";

export default function MealsPage() {
  const { workspace, groups, scopeGroups, label, scope, activeGroup, personalGroup } = useScope();
  const { isLoading, isError, error, refetch } = useWorkspaceQuery();
  const sendIngredients = useSendIngredients();
  const deleteTemplate = useDeleteMealTemplate();

  const [anchor, setAnchor] = React.useState(() => new Date());
  const [selectedDay, setSelectedDay] = React.useState(todayISO());
  const [mealTarget, setMealTarget] = React.useState<MealDialogTarget | null>(null);
  const [templateOpen, setTemplateOpen] = React.useState(false);
  const [deleteTemplateId, setDeleteTemplateId] = React.useState<string | null>(null);
  const [sendingWeek, setSendingWeek] = React.useState(false);

  const groupIds = React.useMemo(
    () => new Set(scopeGroups.map((group) => group.id)),
    [scopeGroups],
  );
  const week = React.useMemo(() => weekDates(anchor), [anchor]);
  const weekKeys = React.useMemo(() => week.map((day) => iso(day)), [week]);
  const today = todayISO();
  const weekStartKey = weekKeys[0];
  const weekEndKey = weekKeys[weekKeys.length - 1];

  const defaultGroupId =
    activeGroup?.id ??
    personalGroup?.id ??
    groups.find((group) => !group.isPersonal)?.id ??
    groups[0]?.id ??
    "";

  React.useEffect(() => {
    const target = new URLSearchParams(window.location.search).get("date");
    if (target && /^\d{4}-\d{2}-\d{2}$/.test(target)) {
      setAnchor(parseDate(target));
      setSelectedDay(target);
    }
  }, []);

  React.useEffect(() => {
    if (!weekKeys.includes(selectedDay)) {
      setSelectedDay(weekKeys.includes(today) ? today : weekStartKey);
    }
  }, [selectedDay, today, weekKeys, weekStartKey]);

  const weekPlans = React.useMemo(
    () =>
      (workspace?.mealPlans ?? [])
        .filter(
          (plan) =>
            groupIds.has(plan.groupId) &&
            plan.date >= weekStartKey &&
            plan.date <= weekEndKey,
        )
        .sort((a, b) => {
          if (a.date !== b.date) return a.date.localeCompare(b.date);
          return (
            MEAL_TYPES.findIndex((item) => item.value === a.mealType) -
            MEAL_TYPES.findIndex((item) => item.value === b.mealType)
          );
        }),
    [workspace?.mealPlans, groupIds, weekStartKey, weekEndKey],
  );

  const plansByCell = React.useMemo(() => {
    const map = new Map<string, MealPlan[]>();
    weekPlans.forEach((plan) => {
      const key = `${plan.date}|${plan.mealType}`;
      map.set(key, [...(map.get(key) ?? []), plan]);
    });
    return map;
  }, [weekPlans]);

  const templates = React.useMemo(
    () =>
      (workspace?.mealTemplates ?? [])
        .filter((template) => groupIds.has(template.groupId))
        .sort((a, b) => a.name.localeCompare(b.name)),
    [workspace?.mealTemplates, groupIds],
  );

  const ingredientCount = React.useMemo(
    () =>
      new Set(weekPlans.flatMap((plan) => plan.ingredients.map((item) => item.toLowerCase())))
        .size,
    [weekPlans],
  );

  const plannedSlots = new Set(weekPlans.map((plan) => `${plan.date}|${plan.mealType}`)).size;
  const selectedDate = weekKeys.includes(selectedDay)
    ? selectedDay
    : weekKeys.includes(today)
      ? today
      : weekStartKey;

  const deleteTarget = templates.find((template) => template.id === deleteTemplateId);

  function openAdd(date: string, mealType: MealType) {
    setMealTarget({
      date,
      mealType,
      groupId: defaultGroupId || undefined,
    });
  }

  function openPlan(plan: MealPlan) {
    setMealTarget({ date: plan.date, mealType: plan.mealType, plan });
  }

  function openTemplate(template: MealTemplate) {
    setMealTarget({
      date: selectedDate,
      mealType: template.defaultMealType,
      groupId: template.groupId,
      template,
    });
  }

  async function sendTemplate(template: MealTemplate) {
    await sendIngredients.mutateAsync({
      groupId: template.groupId,
      ingredients: template.ingredients,
    });
  }

  async function sendWeek() {
    const byGroup = new Map<string, string[]>();
    weekPlans.forEach((plan) => {
      if (!plan.ingredients.length) return;
      byGroup.set(plan.groupId, [...(byGroup.get(plan.groupId) ?? []), ...plan.ingredients]);
    });
    if (!byGroup.size) {
      toast.info("No ingredients planned this week yet");
      return;
    }
    setSendingWeek(true);
    try {
      for (const [groupId, ingredients] of Array.from(byGroup.entries())) {
        await sendIngredients.mutateAsync({ groupId, ingredients });
      }
    } finally {
      setSendingWeek(false);
    }
  }

  async function handleDeleteTemplate() {
    if (!deleteTemplateId) return;
    await deleteTemplate.mutateAsync(deleteTemplateId);
    setDeleteTemplateId(null);
  }

  if (isError && !workspace) {
    return (
      <div className="grid min-h-[50vh] place-items-center">
        <div className="max-w-md text-center">
          <p className="font-display text-2xl">The meal planner didn&apos;t open.</p>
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
    return <MealsSkeleton />;
  }

  return (
    <div>
      <PageHeader
        eyebrow={
          <>
            <span className="inline-flex items-center gap-1.5">
              <UtensilsCrossed className="h-3 w-3" />
              Meal planner
            </span>
            <span className="h-1 w-1 rounded-full bg-border" />
            <span>{label}</span>
          </>
        }
        title={
          <>
            A week of meals, <span className="text-forest-600">planned calmly</span>
          </>
        }
        description={
          scope.type === "all"
            ? "Breakfast through dinner for every space. Plan once, then send the ingredients straight to a shopping list."
            : `Breakfast through dinner for ${label}. Plan the week, then send ingredients straight to the shopping list.`
        }
        actions={
          <>
            <Button variant="outline" onClick={() => setTemplateOpen(true)}>
              <Bookmark className="h-4 w-4" />
              Meal ideas
            </Button>
            <Button onClick={() => openAdd(selectedDate, "dinner")}>
              <Plus className="h-4 w-4" />
              Add meal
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
              onClick={() => setAnchor((value) => addDays(value, -7))}
              aria-label="Previous week"
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => setAnchor((value) => addDays(value, 7))}
              aria-label="Next week"
            >
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-[1.35rem] leading-none tracking-[-0.02em]">
                {weekRangeLabel(anchor)}
              </h2>
              {weekKeys.includes(today) && <Badge variant="success">This week</Badge>}
            </div>
            <p className="mt-1 text-[10px] font-medium text-muted-foreground">
              {weekPlans.length} meal{weekPlans.length === 1 ? "" : "s"} planned ·{" "}
              {ingredientCount} ingredient{ingredientCount === 1 ? "" : "s"}
            </p>
          </div>

          <div className="ml-auto flex flex-wrap items-center gap-2">
            {!weekKeys.includes(today) && (
              <Button variant="ghost" size="sm" onClick={() => setAnchor(new Date())}>
                <CalendarDays className="h-3.5 w-3.5" />
                This week
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={() => void sendWeek()}
              disabled={sendingWeek || weekPlans.length === 0}
            >
              {sendingWeek ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <ShoppingBasket className="h-3.5 w-3.5" />
              )}
              Shop this week
            </Button>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2 border-t border-border/60 pt-3">
          <MiniStat label="Slots filled" value={`${plannedSlots}/28`} />
          <MiniStat label="Ingredients" value={String(ingredientCount)} />
          <MiniStat label="Saved ideas" value={String(templates.length)} />
        </div>
      </Card>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div>
          <div className="hidden overflow-hidden rounded-3xl border border-border/80 bg-card shadow-soft lg:grid lg:grid-cols-7">
            {week.map((day) => {
              const key = iso(day);
              const isToday = key === today;
              const dayMeals = weekPlans.filter((plan) => plan.date === key);
              return (
                <div
                  key={key}
                  className={cn(
                    "border-r border-border/60 last:border-r-0",
                    isToday && "bg-cream-50/80",
                  )}
                >
                  <div
                    className={cn(
                      "border-b border-border/60 px-2 pb-2.5 pt-3 text-center",
                      isToday && "bg-forest-950 text-cream-100",
                    )}
                  >
                    <p
                      className={cn(
                        "text-[9px] font-bold uppercase tracking-[0.16em]",
                        isToday ? "text-cream-300/70" : "text-muted-foreground",
                      )}
                    >
                      {format(day, "EEE")}
                    </p>
                    <p
                      className={cn(
                        "mt-0.5 font-display text-2xl leading-none",
                        isToday ? "text-cream-50" : "text-forest-950",
                      )}
                    >
                      {format(day, "d")}
                    </p>
                    <p
                      className={cn(
                        "mt-0.5 text-[8px] font-semibold uppercase tracking-wider",
                        isToday ? "text-cream-300/60" : "text-muted-foreground/60",
                      )}
                    >
                      {format(day, "MMM")}
                    </p>
                  </div>

                  <div className="space-y-2 p-1.5">
                    {MEAL_TYPES.map((type) => {
                      const cellMeals = plansByCell.get(`${key}|${type.value}`) ?? [];
                      return (
                        <div key={type.value} className="group/slot">
                          <div className="flex items-center justify-between px-1">
                            <span className="flex items-center gap-1 text-[8px] font-bold uppercase tracking-[0.1em] text-muted-foreground/70">
                              <span>{type.emoji}</span>
                              {type.label}
                            </span>
                            <button
                              onClick={() => openAdd(key, type.value)}
                              className="grid h-4 w-4 place-items-center rounded-full text-muted-foreground/30 opacity-0 transition-all hover:bg-forest-100 hover:text-forest-700 group-hover/slot:opacity-100"
                              aria-label={`Add ${type.label} for ${format(day, "EEEE")}`}
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>

                          <div className="mt-1 space-y-1">
                            {cellMeals.map((plan) => {
                              const group = groups.find((entry) => entry.id === plan.groupId);
                              const color = groupColorMeta(group?.color ?? "sage");
                              return (
                                <button
                                  key={plan.id}
                                  onClick={() => openPlan(plan)}
                                  className="w-full rounded-xl border border-border/70 bg-cream-50/70 p-1.5 text-left transition-all hover:-translate-y-0.5 hover:border-forest-300 hover:bg-card hover:shadow-sm"
                                >
                                  <div className="flex items-start gap-1.5">
                                    <span className="text-sm leading-none">{plan.emoji}</span>
                                    <span className="min-w-0 flex-1">
                                      <span className="block text-[10px] font-semibold leading-tight text-foreground">
                                        {plan.title}
                                      </span>
                                      {scope.type === "all" && group && (
                                        <span
                                          className="mt-0.5 inline-flex max-w-full items-center gap-0.5 truncate rounded-full px-1 py-px text-[7px] font-bold uppercase tracking-wide"
                                          style={{
                                            backgroundColor: color.soft,
                                            color: color.ink,
                                          }}
                                        >
                                          {group.emoji} {group.name}
                                        </span>
                                      )}
                                      {plan.ingredients.length > 0 && (
                                        <span className="mt-0.5 block truncate text-[8px] text-muted-foreground">
                                          {plan.ingredients.length} ingredients
                                        </span>
                                      )}
                                    </span>
                                  </div>
                                </button>
                              );
                            })}

                            {cellMeals.length === 0 && (
                              <button
                                onClick={() => openAdd(key, type.value)}
                                className="flex w-full items-center justify-center gap-1 rounded-lg border border-dashed border-border/60 py-1.5 text-[8px] font-semibold text-muted-foreground/50 transition-colors hover:border-forest-300 hover:bg-forest-50/50 hover:text-forest-700"
                              >
                                <Plus className="h-2.5 w-2.5" />
                                Add
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  {dayMeals.length > 0 && (
                    <div className="border-t border-border/50 px-2 py-1.5 text-center text-[8px] font-semibold text-muted-foreground/60">
                      {dayMeals.length} planned
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="space-y-3 lg:hidden">
            <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
              {week.map((day) => {
                const key = iso(day);
                const active = key === selectedDate;
                const isToday = key === today;
                const count = weekPlans.filter((plan) => plan.date === key).length;
                return (
                  <button
                    key={key}
                    onClick={() => setSelectedDay(key)}
                    className={cn(
                      "flex min-w-[58px] flex-col items-center rounded-2xl border px-2 py-2 transition-all",
                      active
                        ? "border-forest-950 bg-forest-950 text-cream-100 shadow-sm"
                        : "border-border bg-card text-foreground hover:border-forest-300",
                    )}
                  >
                    <span
                      className={cn(
                        "text-[8px] font-bold uppercase tracking-wider",
                        active ? "text-cream-300/60" : "text-muted-foreground",
                      )}
                    >
                      {format(day, "EEE")}
                    </span>
                    <span className="mt-0.5 font-display text-xl leading-none">
                      {format(day, "d")}
                    </span>
                    <span
                      className={cn(
                        "mt-1 flex items-center gap-0.5 text-[8px] font-semibold",
                        active ? "text-cream-300/60" : "text-muted-foreground/60",
                      )}
                    >
                      {isToday && <span className="h-1 w-1 rounded-full bg-clay-400" />}
                      {count ? `${count} meal${count === 1 ? "" : "s"}` : "open"}
                    </span>
                  </button>
                );
              })}
            </div>

            <Card className="p-4">
              <div className="flex items-center justify-between gap-3 border-b border-border/60 pb-3">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground">
                    {selectedDate === today ? "Today" : format(parseDay(selectedDate), "EEEE")}
                  </p>
                  <h2 className="mt-1 font-display text-2xl leading-none tracking-[-0.02em]">
                    {formatLongDate(selectedDate)}
                  </h2>
                </div>
                <Button size="sm" onClick={() => openAdd(selectedDate, "dinner")}>
                  <Plus className="h-3.5 w-3.5" />
                  Add
                </Button>
              </div>

              <div className="mt-3 space-y-2">
                {MEAL_TYPES.map((type) => {
                  const cellMeals = plansByCell.get(`${selectedDate}|${type.value}`) ?? [];
                  return (
                    <div
                      key={type.value}
                      className="rounded-2xl border border-border/60 bg-cream-50/40 p-2.5"
                    >
                      <div className="flex items-center gap-2">
                        <span className="grid h-7 w-7 place-items-center rounded-lg bg-card text-sm shadow-sm">
                          {type.emoji}
                        </span>
                        <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                          {type.label}
                        </span>
                        <button
                          onClick={() => openAdd(selectedDate, type.value)}
                          className="ml-auto grid h-6 w-6 place-items-center rounded-full bg-card text-forest-700 shadow-sm"
                          aria-label={`Add ${type.label}`}
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <div className="mt-2 space-y-1.5">
                        {cellMeals.map((plan) => {
                          const group = groups.find((entry) => entry.id === plan.groupId);
                          return (
                            <button
                              key={plan.id}
                              onClick={() => openPlan(plan)}
                              className="flex w-full items-center gap-2.5 rounded-xl bg-card px-2.5 py-2 text-left shadow-sm transition-colors hover:bg-forest-50"
                            >
                              <span className="text-base">{plan.emoji}</span>
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-[12px] font-semibold">
                                  {plan.title}
                                </span>
                                <span className="block text-[9px] text-muted-foreground">
                                  {scope.type === "all" && group ? `${group.name} · ` : ""}
                                  {plan.ingredients.length} ingredients
                                </span>
                              </span>
                              <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/50" />
                            </button>
                          );
                        })}
                        {cellMeals.length === 0 && (
                          <button
                            onClick={() => openAdd(selectedDate, type.value)}
                            className="flex w-full items-center justify-center gap-1 rounded-xl border border-dashed border-border py-2 text-[10px] font-semibold text-muted-foreground transition-colors hover:border-forest-300 hover:text-forest-700"
                          >
                            <Plus className="h-3 w-3" />
                            Nothing planned
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          </div>
        </div>

        <div className="space-y-4">
          <Card className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                  Saved meals
                </p>
                <h2 className="mt-1 font-display text-xl leading-tight tracking-[-0.02em]">
                  Meal ideas
                </h2>
              </div>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => setTemplateOpen(true)}
                aria-label="New meal idea"
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>

            <div className="mt-3 space-y-1.5">
              {templates.length === 0 && (
                <div className="rounded-2xl border border-dashed border-border bg-cream-50/50 p-4 text-center">
                  <span className="mx-auto grid h-9 w-9 place-items-center rounded-xl bg-card text-forest-600 shadow-sm">
                    <Bookmark className="h-4 w-4" />
                  </span>
                  <p className="mt-2 text-[11px] font-semibold">No saved ideas yet</p>
                  <p className="mt-0.5 text-[10px] leading-relaxed text-muted-foreground">
                    Save the dishes you cook often and plan them in one tap.
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-3"
                    onClick={() => setTemplateOpen(true)}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Save a meal idea
                  </Button>
                </div>
              )}

              {templates.map((template) => {
                const group = groups.find((entry) => entry.id === template.groupId);
                const color = groupColorMeta(group?.color ?? "sage");
                return (
                  <div
                    key={template.id}
                    className="group/template flex items-center gap-2 rounded-xl border border-transparent px-1.5 py-1.5 transition-colors hover:border-border hover:bg-cream-50"
                  >
                    <span
                      className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-base"
                      style={{ backgroundColor: color.soft }}
                    >
                      {template.emoji}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[11px] font-semibold">{template.name}</p>
                      <p className="truncate text-[9px] text-muted-foreground">
                        {mealTypeMeta(template.defaultMealType).label} ·{" "}
                        {template.ingredients.length} ingredients
                      </p>
                    </div>
                    <button
                      onClick={() => openTemplate(template)}
                      className="shrink-0 rounded-full bg-forest-100 px-2 py-1 text-[9px] font-bold text-forest-800 opacity-100 transition-colors hover:bg-forest-200 sm:opacity-0 sm:group-hover/template:opacity-100"
                    >
                      Plan
                    </button>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          className="h-6 w-6 text-muted-foreground"
                          aria-label={`More options for ${template.name}`}
                        >
                          <MoreHorizontal className="h-3.5 w-3.5" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onSelect={() => openTemplate(template)}>
                          <UtensilsCrossed className="h-4 w-4" />
                          Plan this meal
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onSelect={() => void sendTemplate(template)}
                          disabled={!template.ingredients.length}
                        >
                          <ShoppingBasket className="h-4 w-4" />
                          Send ingredients
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          onSelect={() => setDeleteTemplateId(template.id)}
                          className="text-clay-700 focus:text-clay-700"
                        >
                          <Trash2 className="h-4 w-4" />
                          Delete idea
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                );
              })}
            </div>
          </Card>

          <Card className="relative overflow-hidden bg-forest-950 p-4 text-cream-100">
            <div
              className="pointer-events-none absolute inset-0 opacity-70"
              style={{
                backgroundImage:
                  "radial-gradient(circle at 90% 0%, rgba(205,101,69,0.25), transparent 40%), radial-gradient(circle at 0% 100%, rgba(111,154,126,0.22), transparent 45%)",
              }}
            />
            <div className="relative">
              <Sparkles className="h-4 w-4 text-clay-300" />
              <h3 className="mt-2.5 font-display text-xl leading-tight text-cream-50">
                From menu to trolley
              </h3>
              <p className="mt-1.5 text-[10px] leading-relaxed text-cream-300/60">
                Send a meal&apos;s ingredients to the shopping list and skip the
                last-minute “what were we out of?”.
              </p>
              <Button
                size="sm"
                className="mt-3 bg-cream-100 text-forest-950 hover:bg-white"
                onClick={() => void sendWeek()}
                disabled={sendingWeek || weekPlans.length === 0}
              >
                {sendingWeek ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <ShoppingBasket className="h-3.5 w-3.5" />
                )}
                Send this week
              </Button>
            </div>
          </Card>

          {weekPlans.length === 0 && (
            <Card className="p-4">
              <EmptyState
                icon={UtensilsCrossed}
                title="A blank menu"
                description="Start with one dinner. The rest of the week can follow."
                action={
                  <Button size="sm" onClick={() => openAdd(selectedDate, "dinner")}>
                    <CirclePlus className="h-3.5 w-3.5" />
                    Plan a meal
                  </Button>
                }
                className="border-0 bg-transparent px-0 py-4"
              />
            </Card>
          )}
        </div>
      </div>

      <MealDialog target={mealTarget} onClose={() => setMealTarget(null)} />
      <TemplateDialog open={templateOpen} onOpenChange={setTemplateOpen} />
      <ConfirmDialog
        open={Boolean(deleteTemplateId)}
        onOpenChange={(open) => {
          if (!open) setDeleteTemplateId(null);
        }}
        title={`Delete “${deleteTarget?.name ?? "this idea"}”?`}
        description="This removes the saved idea. Any meals already planned from it stay on the calendar."
        confirmLabel="Delete idea"
        pending={deleteTemplate.isPending}
        onConfirm={handleDeleteTemplate}
      />
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-cream-50 px-3 py-2">
      <p className="text-[8px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
        {label}
      </p>
      <p className="mt-0.5 font-display text-lg leading-none text-forest-950">{value}</p>
    </div>
  );
}

function parseDay(value: string) {
  return new Date(`${value}T00:00:00`);
}

function MealsSkeleton() {
  return (
    <div>
      <div className="space-y-3 pb-6">
        <Skeleton className="h-3 w-40" />
        <Skeleton className="h-10 w-[420px] max-w-full" />
        <Skeleton className="h-4 w-full max-w-xl" />
      </div>
      <Skeleton className="mb-4 h-[130px] rounded-3xl" />
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
        <Skeleton className="h-[560px] rounded-3xl" />
        <div className="space-y-4">
          <Skeleton className="h-[320px] rounded-3xl" />
          <Skeleton className="h-[180px] rounded-3xl" />
        </div>
      </div>
    </div>
  );
}
