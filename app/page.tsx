"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  CalendarHeart,
  Check,
  ChevronRight,
  CirclePlus,
  Layers3,
  ListChecks,
  Plus,
  ShoppingBasket,
  Sparkles,
  UserPlus,
  UtensilsCrossed,
  Wallet,
} from "lucide-react";
import { CreateGroupDialog } from "@/components/create-group-dialog";
import { EmptyState } from "@/components/empty-state";
import { InviteDialog } from "@/components/invite-dialog";
import { PageHeader } from "@/components/page-header";
import { useQuickAdd } from "@/components/quick-add";
import { UserAvatar, MemberStack } from "@/components/user-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency } from "@/lib/currency";
import {
  daysUntil,
  eventCountdownLabel,
  format,
  formatLongDate,
  monthKey,
  monthLabel,
  parseDate,
} from "@/lib/dates";
import { groupColorMeta, mealTypeMeta, transactionCategoryMeta } from "@/lib/meta";
import { useScope } from "@/lib/scope-context";
import {
  inGroups,
  memberFor,
  memberName,
  monthlySummary,
  nextEvent,
  scopeItems,
  scopeLists,
  scopeMembers as getScopeMembers,
  shoppingSummary,
  todayMeals,
  upcomingEvents,
} from "@/lib/selectors";
import { useToggleItem, useWorkspaceQuery } from "@/lib/workspace-hooks";
import { cn, percent } from "@/lib/utils";

function useGreeting() {
  const [now, setNow] = React.useState<Date | null>(null);
  React.useEffect(() => setNow(new Date()), []);
  const greeting = !now
    ? "Welcome back"
    : now.getHours() < 12
      ? "Good morning"
      : now.getHours() < 17
        ? "Good afternoon"
        : "Good evening";
  return { now, greeting };
}

export default function DashboardPage() {
  const { workspace, scopeGroups, scope, label, setGroupScope, groups, scopeMembers } = useScope();
  const { isLoading, isError, error, refetch } = useWorkspaceQuery();
  const { openQuickAdd } = useQuickAdd();
  const toggleItem = useToggleItem();
  const { now, greeting } = useGreeting();
  const [inviteOpen, setInviteOpen] = React.useState(false);
  const [createGroupOpen, setCreateGroupOpen] = React.useState(false);

  const groupIds = React.useMemo(
    () => new Set(scopeGroups.map((group) => group.id)),
    [scopeGroups],
  );
  const lists = React.useMemo(() => scopeLists(workspace, groupIds), [workspace, groupIds]);
  const items = React.useMemo(() => scopeItems(workspace, lists), [workspace, lists]);
  const shopping = React.useMemo(() => shoppingSummary(items), [items]);
  const meals = React.useMemo(() => todayMeals(workspace, groupIds), [workspace, groupIds]);
  const events = React.useMemo(() => upcomingEvents(workspace, groupIds, 7), [workspace, groupIds]);
  const monthly = React.useMemo(
    () => monthlySummary(workspace, groupIds, monthKey()),
    [workspace, groupIds],
  );
  const members = React.useMemo(() => getScopeMembers(workspace, groupIds), [workspace, groupIds]);

  const pendingItems = React.useMemo(
    () =>
      items
        .filter((item) => !item.checked)
        .sort((a, b) => {
          if (Boolean(a.assignedTo) !== Boolean(b.assignedTo)) return a.assignedTo ? -1 : 1;
          return a.name.localeCompare(b.name);
        })
        .slice(0, 4),
    [items],
  );

  const firstName = workspace?.profile.name.split(" ")[0] ?? "there";
  const currency = workspace?.profile.currency ?? "INR";
  const hasBudget = monthly.budgets.length > 0;
  const next = React.useMemo(
    () => events[0] ?? nextEvent(workspace, groupIds),
    [events, workspace, groupIds],
  );

  if (isError && !workspace) {
    return (
      <div className="grid min-h-[50vh] place-items-center">
        <div className="max-w-md text-center">
          <p className="font-display text-2xl">We couldn&apos;t open your workspace.</p>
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
    return <DashboardSkeleton />;
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={
          <>
            <span className="inline-flex items-center gap-1.5">
              <Layers3 className="h-3 w-3" />
              {label}
            </span>
            <span className="h-1 w-1 rounded-full bg-border" />
            <span>{now ? formatLongDate(now) : "Today"}</span>
          </>
        }
        title={
          <>
            {greeting}, <span className="text-forest-600">{firstName}</span>
          </>
        }
        description={
          scope.type === "all"
            ? "A little of everything, gathered in one place. Here's how your week is shaping up."
            : `Everything in ${label}, at a glance — lists, meals, money and the next thing to celebrate.`
        }
        actions={
          <>
            <Button variant="outline" onClick={() => setInviteOpen(true)}>
              <UserPlus className="h-4 w-4" />
              Invite
            </Button>
            <Button onClick={() => openQuickAdd("expense")}>
              <Plus className="h-4 w-4" />
              Quick add
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Link href="/meals/" className="group">
          <StatCard
            icon={UtensilsCrossed}
            tint="bg-forest-100 text-forest-700"
            label="Today's meals"
            value={String(meals.length)}
            suffix={meals.length === 1 ? "meal" : "meals"}
            hint={
              meals.length
                ? `${mealTypeMeta(meals[meals.length - 1].mealType).label}: ${meals[meals.length - 1].title}`
                : "Nothing planned yet"
            }
            progress={percent(meals.length, 4)}
            accent="forest"
          />
        </Link>
        <Link href="/events/" className="group">
          <StatCard
            icon={CalendarHeart}
            tint="bg-clay-100 text-clay-700"
            label="Next 7 days"
            value={String(events.length)}
            suffix={events.length === 1 ? "event" : "events"}
            hint={
              next
                ? `${next.title} · ${eventCountdownLabel(next.date, next.endDate)}`
                : "No events coming up"
            }
            progress={events.length ? 100 : 0}
            accent="clay"
          />
        </Link>
        <Link href="/shopping/" className="group">
          <StatCard
            icon={ShoppingBasket}
            tint="bg-ochre-100 text-ochre-700"
            label="Shopping"
            value={String(shopping.pending)}
            suffix="to pick up"
            hint={`${shopping.completed} of ${shopping.total} already done`}
            progress={shopping.progress}
            accent="ochre"
          />
        </Link>
        <Link href="/finances/" className="group">
          <StatCard
            icon={Wallet}
            tint="bg-sky-100 text-sky-700"
            label="Monthly budget"
            value={
              hasBudget
                ? formatCurrency(Math.abs(monthly.remaining), currency, { compact: true })
                : "Not set"
            }
            suffix={hasBudget ? (monthly.remaining >= 0 ? "left" : "over") : "budget"}
            hint={
              hasBudget
                ? `${formatCurrency(monthly.spent, currency, { compact: true })} of ${formatCurrency(monthly.budget, currency, { compact: true })} spent`
                : `${formatCurrency(monthly.spent, currency, { compact: true })} spent this month`
            }
            progress={hasBudget ? monthly.progress : 0}
            accent={hasBudget && monthly.progress > 90 ? "clay" : "sky"}
          />
        </Link>
      </div>

      <div className="grid gap-5 xl:grid-cols-12">
        <div className="space-y-5 xl:col-span-7">
          <Card className="overflow-hidden">
            <CardHeader className="flex-row items-start justify-between space-y-0 pb-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                  At the table
                </p>
                <h2 className="mt-1.5 font-display text-[1.65rem] leading-tight tracking-[-0.02em]">
                  Today&apos;s meals
                </h2>
              </div>
              <Button asChild variant="ghost" size="sm" className="text-muted-foreground">
                <Link href="/meals/">
                  Open planner
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </CardHeader>
            <CardContent className="space-y-1.5">
              {meals.length === 0 ? (
                <EmptyState
                  icon={UtensilsCrossed}
                  title="The table is open"
                  description="Plan breakfast, lunch or dinner and it will show up here."
                  action={
                    <Button size="sm" onClick={() => openQuickAdd("meal")}>
                      <Plus className="h-3.5 w-3.5" /> Plan a meal
                    </Button>
                  }
                  className="border-0 bg-cream-50 py-8"
                />
              ) : (
                meals.map((meal) => {
                  const group = groups.find((item) => item.id === meal.groupId);
                  const meta = mealTypeMeta(meal.mealType);
                  return (
                    <Link
                      key={meal.id}
                      href="/meals/"
                      className="flex items-center gap-3 rounded-2xl px-2 py-2.5 transition-colors hover:bg-cream-50"
                    >
                      <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-cream-100 text-lg">
                        {meal.emoji}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-[9px] font-bold uppercase tracking-[0.15em] text-muted-foreground">
                            {meta.label}
                          </span>
                          {group && (
                            <span
                              className="inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-wider"
                              style={{
                                backgroundColor: groupColorMeta(group.color).soft,
                                color: groupColorMeta(group.color).ink,
                              }}
                            >
                              {group.emoji} {group.name}
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 truncate text-[13px] font-semibold text-foreground">
                          {meal.title}
                        </p>
                      </div>
                      <span className="hidden text-[10px] font-medium text-muted-foreground sm:block">
                        {meal.ingredients.length} ingredients
                      </span>
                      <ChevronRight className="h-4 w-4 text-muted-foreground/50" />
                    </Link>
                  );
                })
              )}
              {meals.length > 0 && meals.length < 4 && (
                <button
                  onClick={() => openQuickAdd("meal")}
                  className="flex w-full items-center gap-2 rounded-2xl border border-dashed border-border/80 px-3 py-2.5 text-left text-[11px] font-semibold text-muted-foreground transition-colors hover:border-forest-300 hover:bg-forest-50/40 hover:text-forest-700"
                >
                  <CirclePlus className="h-3.5 w-3.5" />
                  Plan another meal for today
                </button>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-start justify-between space-y-0 pb-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                  Lists in motion
                </p>
                <h2 className="mt-1.5 font-display text-[1.65rem] leading-tight tracking-[-0.02em]">
                  Shopping & to-dos
                </h2>
              </div>
              <Button asChild variant="ghost" size="sm" className="text-muted-foreground">
                <Link href="/shopping/">
                  All lists
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </CardHeader>
            <CardContent>
              <div className="mb-4 flex items-center gap-3 rounded-2xl bg-cream-50 px-3.5 py-3">
                <div className="flex-1">
                  <div className="flex items-center justify-between text-[10px] font-semibold text-muted-foreground">
                    <span>{shopping.completed} picked up</span>
                    <span>{shopping.total ? shopping.progress : 0}%</span>
                  </div>
                  <Progress
                    value={shopping.progress}
                    className="mt-2 h-1.5 bg-forest-100"
                    aria-label="Shopping and to-do completion"
                  />
                </div>
                <div className="grid h-9 w-9 place-items-center rounded-full bg-card text-[11px] font-bold text-forest-700 shadow-sm">
                  {shopping.pending}
                </div>
              </div>

              {pendingItems.length === 0 ? (
                <EmptyState
                  icon={Check}
                  title="All clear"
                  description="Every item on your lists is checked off. Enjoy the calm."
                  action={
                    <Button size="sm" variant="outline" onClick={() => openQuickAdd("item")}>
                      <Plus className="h-3.5 w-3.5" /> Add an item
                    </Button>
                  }
                  className="border-0 bg-transparent py-6"
                />
              ) : (
                <div className="space-y-0.5">
                  {pendingItems.map((item) => {
                    const list = lists.find((entry) => entry.id === item.listId);
                    const group = groups.find((entry) => entry.id === list?.groupId);
                    const assignee = memberFor(workspace, item.assignedTo);
                    return (
                      <div
                        key={item.id}
                        className="flex items-center gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-cream-50"
                      >
                        <Checkbox
                          checked={item.checked}
                          onCheckedChange={(checked) =>
                            toggleItem.mutate({
                              itemId: item.id,
                              checked: Boolean(checked),
                              userId: workspace.profile.id,
                            })
                          }
                          aria-label={`Mark ${item.name} as done`}
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[12px] font-semibold">{item.name}</p>
                          <p className="truncate text-[9px] font-medium text-muted-foreground">
                            {list?.name}
                            {group && scope.type === "all" ? ` · ${group.name}` : ""}
                          </p>
                        </div>
                        {item.quantity && (
                          <span className="text-[10px] font-semibold text-muted-foreground">
                            {item.quantity} {item.unit}
                          </span>
                        )}
                        {assignee && (
                          <UserAvatar
                            name={assignee.name}
                            src={assignee.avatarUrl}
                            className="h-6 w-6"
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
              <button
                onClick={() => openQuickAdd("item")}
                className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-border py-2 text-[11px] font-semibold text-muted-foreground transition-colors hover:border-forest-300 hover:text-forest-700"
              >
                <Plus className="h-3.5 w-3.5" />
                Add something to a list
              </button>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-5 xl:col-span-5">
          <Card>
            <CardHeader className="flex-row items-start justify-between space-y-0 pb-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                  Looking ahead
                </p>
                <h2 className="mt-1.5 font-display text-[1.65rem] leading-tight tracking-[-0.02em]">
                  Coming up
                </h2>
              </div>
              <Button asChild variant="ghost" size="sm" className="text-muted-foreground">
                <Link href="/events/">
                  Calendar
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </CardHeader>
            <CardContent>
              {events.length === 0 ? (
                <EmptyState
                  icon={CalendarDays}
                  title="A clear week"
                  description={
                    next
                      ? `The next thing is ${next.title}, ${eventCountdownLabel(next.date, next.endDate).toLowerCase()}.`
                      : "No birthdays, trips or functions on the horizon yet."
                  }
                  action={
                    <Button size="sm" variant="outline" onClick={() => openQuickAdd("event")}>
                      <Plus className="h-3.5 w-3.5" /> Add an event
                    </Button>
                  }
                  className="border-0 bg-transparent py-6"
                />
              ) : (
                <div className="space-y-2">
                  {events.slice(0, 3).map((event) => {
                    const group = groups.find((entry) => entry.id === event.groupId);
                    const date = parseDate(event.date);
                    const soon = daysUntil(event.date) <= 1;
                    return (
                      <Link
                        key={event.id}
                        href="/events/"
                        className="group flex items-center gap-3 rounded-2xl border border-transparent px-2 py-2 transition-all hover:border-border hover:bg-cream-50"
                      >
                        <div
                          className={cn(
                            "grid h-12 w-12 shrink-0 place-items-center rounded-2xl text-center",
                            soon ? "bg-clay-100" : "bg-cream-100",
                          )}
                        >
                          <span
                            className={cn(
                              "text-[8px] font-bold uppercase tracking-wider",
                              soon ? "text-clay-700" : "text-muted-foreground",
                            )}
                          >
                            {format(date, "MMM")}
                          </span>
                          <span
                            className={cn(
                              "-mt-0.5 font-display text-xl leading-none",
                              soon ? "text-clay-700" : "text-forest-900",
                            )}
                          >
                            {format(date, "d")}
                          </span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[13px] font-semibold">{event.title}</p>
                          <p className="truncate text-[10px] text-muted-foreground">
                            {group?.emoji} {group?.name} · {event.location || "No location"}
                          </p>
                        </div>
                        <span
                          className={cn(
                            "shrink-0 rounded-full px-2 py-1 text-[9px] font-bold",
                            soon
                              ? "bg-clay-100 text-clay-700"
                              : "bg-muted text-muted-foreground",
                          )}
                        >
                          {eventCountdownLabel(event.date, event.endDate)}
                        </span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="relative overflow-hidden bg-forest-950 text-cream-100">
            <div
              className="pointer-events-none absolute inset-0 opacity-70"
              style={{
                backgroundImage:
                  "radial-gradient(circle at 90% 10%, rgba(205,101,69,0.24), transparent 36%), radial-gradient(circle at 10% 100%, rgba(111,154,126,0.22), transparent 42%)",
              }}
            />
            <CardHeader className="relative flex-row items-start justify-between space-y-0 pb-2">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-cream-300/50">
                  {monthLabel(monthKey())}
                </p>
                <h2 className="mt-1.5 font-display text-[1.65rem] leading-tight tracking-[-0.02em] text-cream-50">
                  Money, in focus
                </h2>
              </div>
              <Button
                asChild
                variant="ghost"
                size="sm"
                className="text-cream-200/60 hover:bg-white/10 hover:text-cream-50"
              >
                <Link href="/finances/">
                  Details
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </CardHeader>
            <CardContent className="relative">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <p className="font-display text-[2.6rem] leading-none tracking-[-0.03em] text-cream-50">
                    {hasBudget
                      ? formatCurrency(Math.abs(monthly.remaining), currency, { compact: true })
                      : "Not set"}
                  </p>
                  <p className="mt-1.5 text-[11px] font-medium text-cream-300/55">
                    {hasBudget
                      ? `${monthly.remaining >= 0 ? "left to spend" : "over budget"} · `
                      : ""}
                    {formatCurrency(monthly.spent, currency, { compact: true })} spent
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-cream-300/40">
                    Budget
                  </p>
                  <p className="mt-1 text-[13px] font-semibold text-cream-100">
                    {hasBudget
                      ? formatCurrency(monthly.budget, currency, { compact: true })
                      : "—"}
                  </p>
                </div>
              </div>

              <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10">
                <div
                  className={cn(
                    "h-full rounded-full transition-all duration-700",
                    monthly.progress > 90 ? "bg-clay-400" : "bg-forest-300",
                  )}
                  style={{ width: `${hasBudget ? Math.min(monthly.progress, 100) : 0}%` }}
                />
              </div>
              <div className="mt-1.5 flex justify-between text-[9px] font-semibold text-cream-300/45">
                <span>{hasBudget ? `${monthly.progress}% used` : "No budget set"}</span>
                <span>
                  {hasBudget
                    ? `${formatCurrency(Math.abs(monthly.remaining), currency, {
                        compact: true,
                      })} ${monthly.remaining >= 0 ? "left" : "over"}`
                    : "No budget set"}
                </span>
              </div>

              <div className="mt-5 space-y-2.5">
                {monthly.categories.slice(0, 4).map((category) => {
                  const meta = transactionCategoryMeta(category.category);
                  return (
                    <div key={category.category} className="flex items-center gap-2.5">
                      <span className="w-5 text-center text-[13px]">{meta.emoji}</span>
                      <span className="w-24 truncate text-[10px] font-medium text-cream-200/65">
                        {meta.label}
                      </span>
                      <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/10">
                        <div
                          className="h-full rounded-full bg-clay-400/80"
                          style={{
                            width: `${percent(category.total, Math.max(monthly.spent, 1))}%`,
                          }}
                        />
                      </div>
                      <span className="w-14 text-right text-[10px] font-semibold text-cream-100/80">
                        {formatCurrency(category.total, currency, { compact: true })}
                      </span>
                    </div>
                  );
                })}
                {monthly.categories.length === 0 && (
                  <p className="rounded-xl bg-white/[0.04] px-3 py-3 text-center text-[10px] text-cream-300/50">
                    No expenses logged this month yet.
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <Card>
        <CardHeader className="flex-row items-start justify-between space-y-0 pb-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
              Who you plan with
            </p>
            <h2 className="mt-1.5 font-display text-[1.65rem] leading-tight tracking-[-0.02em]">
              Your circles
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => setInviteOpen(true)}>
              <UserPlus className="h-3.5 w-3.5" />
              Invite
            </Button>
            <Button size="sm" variant="secondary" onClick={() => setCreateGroupOpen(true)}>
              <Plus className="h-3.5 w-3.5" />
              New space
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {groups.map((group) => {
              const color = groupColorMeta(group.color);
              const groupMembers = (workspace.members ?? []).filter(
                (member) => member.groupId === group.id && member.status === "active",
              );
              const groupLists = (workspace.lists ?? []).filter(
                (list) => list.groupId === group.id,
              );
              const listIds = new Set(groupLists.map((list) => list.id));
              const pending = (workspace.items ?? []).filter(
                (item) => listIds.has(item.listId) && !item.checked,
              ).length;
              const upcoming = nextEvent(workspace, new Set([group.id]));
              const active = scope.type === "group" && scope.groupId === group.id;
              return (
                <button
                  key={group.id}
                  onClick={() => setGroupScope(group.id)}
                  className={cn(
                    "group relative overflow-hidden rounded-2xl border p-4 text-left transition-all hover:-translate-y-0.5 hover:shadow-md",
                    active
                      ? "border-forest-400 bg-forest-50/60 shadow-sm"
                      : "border-border bg-card",
                  )}
                >
                  <div
                    className="pointer-events-none absolute -right-8 -top-10 h-24 w-24 rounded-full opacity-50 blur-2xl"
                    style={{ backgroundColor: color.soft }}
                  />
                  <div className="relative flex items-start justify-between">
                    <div
                      className="grid h-10 w-10 place-items-center rounded-xl text-xl"
                      style={{ backgroundColor: color.soft }}
                    >
                      {group.emoji}
                    </div>
                    {group.isPersonal ? (
                      <Badge variant="muted">Private</Badge>
                    ) : (
                      <MemberStack members={groupMembers} max={3} />
                    )}
                  </div>
                  <p className="relative mt-3 text-[13px] font-bold text-foreground">{group.name}</p>
                  <p className="relative mt-0.5 line-clamp-1 text-[10px] text-muted-foreground">
                    {group.description || `${groupMembers.length} members`}
                  </p>
                  <div className="relative mt-3 flex items-center gap-3 border-t border-border/60 pt-3 text-[9px] font-semibold text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <ListChecks className="h-3 w-3" />
                      {pending} pending
                    </span>
                    <span className="inline-flex items-center gap-1 truncate">
                      <CalendarHeart className="h-3 w-3 shrink-0" />
                      {upcoming ? upcoming.title : "No events"}
                    </span>
                    <ArrowRight className="ml-auto h-3 w-3 shrink-0 opacity-0 transition-opacity group-hover:opacity-100" />
                  </div>
                  {active && (
                    <span className="absolute right-4 top-4 hidden" aria-hidden="true">
                      active
                    </span>
                  )}
                </button>
              );
            })}

            <button
              onClick={() => setCreateGroupOpen(true)}
              className="flex min-h-[154px] flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-cream-50/50 p-4 text-center transition-colors hover:border-forest-300 hover:bg-forest-50/40"
            >
              <span className="grid h-10 w-10 place-items-center rounded-full bg-card text-forest-600 shadow-sm">
                <Plus className="h-4 w-4" />
              </span>
              <span className="mt-2.5 text-[12px] font-semibold">Start another space</span>
              <span className="mt-0.5 text-[10px] text-muted-foreground">
                Family, friends, a trip — your call.
              </span>
            </button>
          </div>
        </CardContent>
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-2 px-1 pb-2 text-[10px] font-medium text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <Sparkles className="h-3 w-3 text-clay-500" />
          {members.length} people across {scopeGroups.length} {scopeGroups.length === 1 ? "space" : "spaces"}
        </span>
        <span>Saved on this device · syncs when you reconnect</span>
      </div>

      <InviteDialog open={inviteOpen} onOpenChange={setInviteOpen} />
      <CreateGroupDialog open={createGroupOpen} onOpenChange={setCreateGroupOpen} />
    </div>
  );
}

function StatCard({
  icon: Icon,
  tint,
  label,
  value,
  suffix,
  hint,
  progress,
  accent,
}: {
  icon: React.ElementType;
  tint: string;
  label: string;
  value: string;
  suffix: string;
  hint: string;
  progress: number;
  accent: "forest" | "clay" | "ochre" | "sky";
}) {
  const bar =
    accent === "clay"
      ? "bg-clay-500"
      : accent === "ochre"
        ? "bg-ochre-500"
        : accent === "sky"
          ? "bg-sky-500"
          : "bg-forest-500";
  return (
    <Card className="h-full overflow-hidden p-4 transition-all group-hover:-translate-y-0.5 group-hover:border-forest-300 group-hover:shadow-md sm:p-5">
      <div className="flex items-start justify-between">
        <div className={cn("grid h-9 w-9 place-items-center rounded-xl", tint)}>
          <Icon className="h-4 w-4" />
        </div>
        <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground/30 transition-colors group-hover:text-forest-500" />
      </div>
      <p className="mt-4 text-[9px] font-bold uppercase tracking-[0.16em] text-muted-foreground">
        {label}
      </p>
      <div className="mt-1 flex flex-wrap items-baseline gap-x-1.5">
        <span className="font-display text-[1.65rem] leading-none tracking-[-0.03em] text-forest-950 sm:text-3xl">
          {value}
        </span>
        <span className="text-[10px] font-semibold text-muted-foreground">{suffix}</span>
      </div>
      <p className="mt-1.5 line-clamp-1 text-[10px] font-medium text-muted-foreground">{hint}</p>
      <div className="mt-3 h-1 overflow-hidden rounded-full bg-cream-200">
        <div className={cn("h-full rounded-full", bar)} style={{ width: `${progress}%` }} />
      </div>
    </Card>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-5">
      <div className="space-y-3 pb-2">
        <Skeleton className="h-3 w-52" />
        <Skeleton className="h-10 w-80 max-w-full" />
        <Skeleton className="h-4 w-full max-w-xl" />
      </div>
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {[0, 1, 2, 3].map((item) => (
          <Skeleton key={item} className="h-[154px] rounded-3xl" />
        ))}
      </div>
      <div className="grid gap-5 xl:grid-cols-12">
        <div className="space-y-5 xl:col-span-7">
          <Skeleton className="h-[340px] rounded-3xl" />
          <Skeleton className="h-[330px] rounded-3xl" />
        </div>
        <div className="space-y-5 xl:col-span-5">
          <Skeleton className="h-[300px] rounded-3xl" />
          <Skeleton className="h-[370px] rounded-3xl" />
        </div>
      </div>
    </div>
  );
}
