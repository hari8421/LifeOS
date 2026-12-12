"use client";

import * as React from "react";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CalendarHeart,
  CalendarPlus,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  Plus,
  Sparkles,
  Users,
  Wallet,
} from "lucide-react";
import { addMonths } from "date-fns";
import { ConfirmDialog } from "@/components/confirm-dialog";
import {
  EventDetailDialog,
  EventDialog,
} from "@/components/events/event-dialogs";
import { TransactionDialog } from "@/components/finances/finance-dialogs";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency } from "@/lib/currency";
import {
  calendarMatrix,
  daysUntil,
  eventCountdownLabel,
  format,
  formatLongDate,
  isEventPast,
  isEventWithinNextDays,
  isSameMonth,
  iso,
  parseISO,
  todayISO,
} from "@/lib/dates";
import { eventTypeMeta, groupColorMeta } from "@/lib/meta";
import { useScope } from "@/lib/scope-context";
import {
  eventChecklist,
  eventSpend,
  inGroups,
} from "@/lib/selectors";
import type { LifeEvent } from "@/lib/types";
import { useDeleteEvent, useWorkspaceQuery } from "@/lib/workspace-hooks";
import { cn, percent } from "@/lib/utils";

type View = "upcoming" | "past" | "calendar";

const VIEWS: { value: View; label: string }[] = [
  { value: "upcoming", label: "Upcoming" },
  { value: "past", label: "Past" },
  { value: "calendar", label: "Calendar" },
];

export default function EventsPage() {
  const { workspace, groups, scopeGroups, scope, label, activeGroup, personalGroup } = useScope();
  const { isLoading, isError, error, refetch } = useWorkspaceQuery();
  const deleteEvent = useDeleteEvent();

  const [view, setView] = React.useState<View>("upcoming");
  const [monthAnchor, setMonthAnchor] = React.useState(() => new Date());
  const [eventOpen, setEventOpen] = React.useState(false);
  const [defaultDate, setDefaultDate] = React.useState(todayISO());
  const [detailEventId, setDetailEventId] = React.useState<string | null>(null);
  const [deleteEventId, setDeleteEventId] = React.useState<string | null>(null);
  const [txnOpen, setTxnOpen] = React.useState(false);
  const [expenseEvent, setExpenseEvent] = React.useState<LifeEvent | null>(null);

  const groupIds = React.useMemo(
    () => new Set(scopeGroups.map((group) => group.id)),
    [scopeGroups],
  );
  const events = React.useMemo(
    () =>
      inGroups(workspace?.events ?? [], groupIds).sort((a, b) => a.date.localeCompare(b.date)),
    [workspace?.events, groupIds],
  );
  const upcoming = React.useMemo(
    () => events.filter((event) => !isEventPast(event.date, event.endDate)),
    [events],
  );
  const past = React.useMemo(
    () =>
      events
        .filter((event) => isEventPast(event.date, event.endDate))
        .sort((a, b) => b.date.localeCompare(a.date)),
    [events],
  );
  const next = upcoming[0];
  const next7 = upcoming.filter((event) =>
    isEventWithinNextDays(event.date, event.endDate, 7),
  );
  const checklistLeft = React.useMemo(
    () =>
      upcoming.flatMap((event) => eventChecklist(workspace, event.id)).filter((item) => !item.done)
        .length,
    [upcoming, workspace],
  );
  const eventBudgetTotal = upcoming.reduce((sum, event) => sum + (event.budget ?? 0), 0);
  const currency = workspace?.profile.currency ?? "INR";

  const detailEvent = events.find((event) => event.id === detailEventId) ?? null;
  const deleteTarget = events.find((event) => event.id === deleteEventId);

  React.useEffect(() => {
    const target = new URLSearchParams(window.location.search).get("event");
    if (target) setDetailEventId(target);
  }, []);

  const defaultGroup =
    activeGroup?.id ??
    personalGroup?.id ??
    groups.find((group) => !group.isPersonal)?.id ??
    groups[0]?.id;

  const today = todayISO();
  const monthKey = format(monthAnchor, "yyyy-MM");
  const monthEvents = events.filter(
    (event) =>
      event.date.slice(0, 7) <= monthKey &&
      (event.endDate ?? event.date).slice(0, 7) >= monthKey,
  );
  const days = calendarMatrix(monthAnchor);

  function openNew(date?: string) {
    setDefaultDate(date ?? todayISO());
    setEventOpen(true);
  }

  function logExpense(event: LifeEvent) {
    setDetailEventId(null);
    setExpenseEvent(event);
    setTxnOpen(true);
  }

  function requestDelete(event: LifeEvent) {
    setDetailEventId(null);
    setDeleteEventId(event.id);
  }

  async function handleDelete() {
    if (!deleteEventId) return;
    await deleteEvent.mutateAsync(deleteEventId);
    setDeleteEventId(null);
  }

  if (isError && !workspace) {
    return (
      <div className="grid min-h-[50vh] place-items-center">
        <div className="max-w-md text-center">
          <p className="font-display text-2xl">Your calendar didn&apos;t open.</p>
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
    return <EventsSkeleton />;
  }

  const nextChecklist = next ? eventChecklist(workspace, next.id) : [];
  const nextDone = nextChecklist.filter((item) => item.done).length;
  const nextSpend = next ? eventSpend(workspace, next.id) : 0;

  return (
    <div>
      <PageHeader
        eyebrow={
          <>
            <span className="inline-flex items-center gap-1.5">
              <CalendarHeart className="h-3 w-3" />
              Events & functions
            </span>
            <span className="h-1 w-1 rounded-full bg-border" />
            <span>{label}</span>
          </>
        }
        title={
          <>
            The things worth <span className="text-forest-600">counting down to</span>
          </>
        }
        description={
          scope.type === "all"
            ? "Birthdays, trips and functions from every space — with the budget and checklist attached, so nothing sneaks up."
            : `Birthdays, trips and functions for ${label} — with the budget and checklist attached.`
        }
        actions={
          <>
            <Button variant="outline" onClick={() => setView("calendar")}>
              <CalendarDays className="h-4 w-4" />
              Calendar
            </Button>
            <Button onClick={() => openNew()}>
              <CalendarPlus className="h-4 w-4" />
              New event
            </Button>
          </>
        }
      />

      <div className="grid gap-4 xl:grid-cols-[1.35fr_1fr]">
        <Card className="relative overflow-hidden bg-forest-950 text-cream-100">
          <div
            className="pointer-events-none absolute inset-0 opacity-75"
            style={{
              backgroundImage:
                "radial-gradient(circle at 88% 0%, rgba(205,101,69,0.28), transparent 38%), radial-gradient(circle at 0% 100%, rgba(111,154,126,0.24), transparent 46%)",
            }}
          />
          <div className="relative flex h-full flex-col p-5">
            <div className="flex items-center justify-between">
              <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-cream-300/50">
                Next up
              </p>
              <Sparkles className="h-3.5 w-3.5 text-clay-300" />
            </div>

            {next ? (
              <>
                <div className="mt-3 flex items-start gap-4">
                  <div className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-cream-100 text-center text-forest-950 shadow-sm">
                    <span className="text-[8px] font-bold uppercase tracking-wider text-forest-700/60">
                      {format(parseISO(next.date), "MMM")}
                    </span>
                    <span className="-mt-0.5 font-display text-3xl leading-none">
                      {format(parseISO(next.date), "d")}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-full bg-white/10 px-2 py-0.5 text-[9px] font-bold text-cream-100">
                        {next.emoji} {eventTypeMeta(next.type).label}
                      </span>
                      <span className="rounded-full bg-clay-500/20 px-2 py-0.5 text-[9px] font-bold text-clay-200">
                        {eventCountdownLabel(next.date, next.endDate)}
                      </span>
                    </div>
                    <h2 className="mt-1.5 font-display text-[1.8rem] leading-tight tracking-[-0.02em] text-cream-50">
                      {next.title}
                    </h2>
                    <p className="mt-1 flex flex-wrap items-center gap-x-2 text-[10px] font-medium text-cream-300/60">
                      <span>{formatLongDate(next.date)}</span>
                      {next.location && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3 w-3" />
                          {next.location}
                        </span>
                      )}
                    </p>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2">
                  <div className="rounded-xl bg-white/[0.06] p-2.5">
                    <p className="text-[8px] font-bold uppercase tracking-[0.14em] text-cream-300/40">
                      Budget
                    </p>
                    <p className="mt-1 text-[12px] font-bold text-cream-50">
                      {next.budget
                        ? `${formatCurrency(nextSpend, currency, { compact: true })} of ${formatCurrency(next.budget, currency, { compact: true })}`
                        : "Open budget"}
                    </p>
                    <Progress
                      value={next.budget ? percent(nextSpend, next.budget) : 0}
                      className="mt-1.5 h-1 bg-white/10"
                      aria-label={`Budget used for ${next.title}`}
                    />
                  </div>
                  <div className="rounded-xl bg-white/[0.06] p-2.5">
                    <p className="text-[8px] font-bold uppercase tracking-[0.14em] text-cream-300/40">
                      Checklist
                    </p>
                    <p className="mt-1 text-[12px] font-bold text-cream-50">
                      {nextChecklist.length
                        ? `${nextDone} of ${nextChecklist.length} ready`
                        : "Nothing on the list"}
                    </p>
                    <Progress
                      value={percent(nextDone, nextChecklist.length)}
                      className="mt-1.5 h-1 bg-white/10"
                      aria-label={`Checklist completion for ${next.title}`}
                    />
                  </div>
                </div>

                <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
                  <Button
                    size="sm"
                    className="bg-cream-100 text-forest-950 hover:bg-white"
                    onClick={() => setDetailEventId(next.id)}
                  >
                    Open details
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-cream-200/70 hover:bg-white/10 hover:text-cream-50"
                    onClick={() => logExpense(next)}
                  >
                    <Wallet className="h-3.5 w-3.5" />
                    Log expense
                  </Button>
                </div>
              </>
            ) : (
              <div className="flex flex-1 flex-col items-start justify-center py-8">
                <span className="grid h-11 w-11 place-items-center rounded-2xl bg-white/[0.08] text-cream-100">
                  <CalendarHeart className="h-5 w-5" />
                </span>
                <h2 className="mt-3 font-display text-2xl text-cream-50">
                  Nothing on the horizon
                </h2>
                <p className="mt-1 max-w-xs text-[11px] leading-relaxed text-cream-300/55">
                  Add a birthday, a trip or a small dinner. The countdown starts the
                  moment it exists.
                </p>
                <Button
                  size="sm"
                  className="mt-4 bg-cream-100 text-forest-950 hover:bg-white"
                  onClick={() => openNew()}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add the first one
                </Button>
              </div>
            )}
          </div>
        </Card>

        <div className="grid grid-cols-2 gap-3">
          <MiniStat
            icon={CalendarDays}
            tint="bg-forest-100 text-forest-700"
            label="Upcoming"
            value={String(upcoming.length)}
            hint={upcoming.length === 1 ? "event ahead" : "events ahead"}
          />
          <MiniStat
            icon={Clock}
            tint="bg-clay-100 text-clay-700"
            label="Next 7 days"
            value={String(next7.length)}
            hint={
              next7.length
                ? eventCountdownLabel(next7[0].date, next7[0].endDate)
                : "A quiet week"
            }
          />
          <MiniStat
            icon={Wallet}
            tint="bg-ochre-100 text-ochre-700"
            label="Event budgets"
            value={formatCurrency(eventBudgetTotal, currency, { compact: true })}
            hint="Across upcoming events"
          />
          <MiniStat
            icon={Check}
            tint="bg-sky-100 text-sky-700"
            label="To prepare"
            value={String(checklistLeft)}
            hint={checklistLeft === 1 ? "checklist item left" : "checklist items left"}
          />
        </div>
      </div>

      <Card className="mt-5 p-3 sm:p-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-full bg-muted p-1">
            {VIEWS.map((item) => (
              <button
                key={item.value}
                onClick={() => setView(item.value)}
                aria-pressed={view === item.value}
                className={cn(
                  "rounded-full px-3 py-1.5 text-[11px] font-bold transition-all",
                  view === item.value
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {item.label}
                {item.value === "upcoming" && upcoming.length > 0 && (
                  <span className="ml-1 text-[9px] text-muted-foreground">{upcoming.length}</span>
                )}
              </button>
            ))}
          </div>

          {view === "calendar" && (
            <div className="ml-auto flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => setMonthAnchor((value) => addMonths(value, -1))}
                aria-label="Previous month"
              >
                <ArrowLeft className="h-4 w-4" />
              </Button>
              <span className="min-w-[128px] text-center font-display text-base">
                {format(monthAnchor, "MMMM yyyy")}
              </span>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => setMonthAnchor((value) => addMonths(value, 1))}
                aria-label="Next month"
              >
                <ArrowRight className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setMonthAnchor(new Date())}
                className="text-[10px]"
              >
                Today
              </Button>
            </div>
          )}

          {view !== "calendar" && (
            <p className="ml-auto text-[10px] font-medium text-muted-foreground">
              {view === "upcoming"
                ? "Sorted by what's next"
                : "The ones that already happened"}
            </p>
          )}
        </div>
      </Card>

      {view === "upcoming" && (
        <div className="mt-4">
          {upcoming.length === 0 ? (
            <Card className="p-5">
              <EmptyState
                icon={CalendarHeart}
                title="No events planned"
                description="A birthday, a dinner, a weekend away — put it on the calendar and the countdown begins."
                action={
                  <Button onClick={() => openNew()}>
                    <CalendarPlus className="h-4 w-4" />
                    Add an event
                  </Button>
                }
                className="border-0 bg-transparent py-8"
              />
            </Card>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {upcoming.map((event) => (
                <EventCard
                  key={event.id}
                  event={event}
                  groupName={
                    scope.type === "all"
                      ? groups.find((group) => group.id === event.groupId)?.name
                      : undefined
                  }
                  groupEmoji={
                    scope.type === "all"
                      ? groups.find((group) => group.id === event.groupId)?.emoji
                      : undefined
                  }
                  groupColor={
                    scope.type === "all"
                      ? groups.find((group) => group.id === event.groupId)?.color
                      : undefined
                  }
                  spend={eventSpend(workspace, event.id)}
                  checklist={eventChecklist(workspace, event.id)}
                  currency={currency}
                  onOpen={() => setDetailEventId(event.id)}
                />
              ))}
              <button
                onClick={() => openNew()}
                className="flex min-h-[200px] flex-col items-center justify-center rounded-3xl border border-dashed border-border bg-cream-50/40 p-5 text-center transition-colors hover:border-forest-300 hover:bg-forest-50/40"
              >
                <span className="grid h-10 w-10 place-items-center rounded-full bg-card text-forest-600 shadow-sm">
                  <Plus className="h-4 w-4" />
                </span>
                <span className="mt-2.5 text-[12px] font-semibold">Add another</span>
                <span className="mt-0.5 text-[10px] text-muted-foreground">
                  The more the merrier.
                </span>
              </button>
            </div>
          )}
        </div>
      )}

      {view === "past" && (
        <div className="mt-4">
          {past.length === 0 ? (
            <Card className="p-5">
              <EmptyState
                icon={Clock}
                title="No history yet"
                description="Once events pass, they'll settle here as a little memory trail."
                className="border-0 bg-transparent py-8"
              />
            </Card>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {past.map((event) => (
                <EventCard
                  key={event.id}
                  event={event}
                  groupName={
                    scope.type === "all"
                      ? groups.find((group) => group.id === event.groupId)?.name
                      : undefined
                  }
                  groupEmoji={
                    scope.type === "all"
                      ? groups.find((group) => group.id === event.groupId)?.emoji
                      : undefined
                  }
                  groupColor={
                    scope.type === "all"
                      ? groups.find((group) => group.id === event.groupId)?.color
                      : undefined
                  }
                  spend={eventSpend(workspace, event.id)}
                  checklist={eventChecklist(workspace, event.id)}
                  currency={currency}
                  onOpen={() => setDetailEventId(event.id)}
                  muted
                />
              ))}
            </div>
          )}
        </div>
      )}

      {view === "calendar" && (
        <div className="mt-4 space-y-4">
          <Card className="overflow-hidden p-2 sm:p-3">
            <div className="grid grid-cols-7">
              {["M", "T", "W", "T", "F", "S", "S"].map((day, index) => (
                <div
                  key={`${day}-${index}`}
                  className="pb-1.5 text-center text-[9px] font-bold uppercase tracking-wider text-muted-foreground"
                >
                  {day}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1">
              {days.map((day) => {
                const key = iso(day);
                const inMonth = isSameMonth(day, monthAnchor);
                const isToday = key === today;
                const dayEvents = events.filter(
                  (event) => event.date <= key && (event.endDate ?? event.date) >= key,
                );
                return (
                  <div
                    key={key}
                    role="button"
                    tabIndex={0}
                    onClick={() => openNew(key)}
                    onKeyDown={(event) => {
                      if (event.target !== event.currentTarget) return;
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        openNew(key);
                      }
                    }}
                    className={cn(
                      "group/day min-h-[72px] cursor-pointer rounded-xl border p-1 text-left transition-colors sm:min-h-[96px] sm:p-1.5",
                      inMonth
                        ? "border-border/60 bg-card hover:border-forest-300 hover:bg-cream-50/60"
                        : "border-transparent bg-cream-50/30 opacity-45",
                      isToday && "border-forest-400 bg-forest-50/60",
                    )}
                    aria-label={`Add an event on ${formatLongDate(day)}`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={cn(
                          "grid h-5 w-5 place-items-center rounded-full text-[10px] font-bold",
                          isToday
                            ? "bg-forest-950 text-cream-100"
                            : inMonth
                              ? "text-foreground"
                              : "text-muted-foreground",
                        )}
                      >
                        {format(day, "d")}
                      </span>
                      {dayEvents.length > 2 && (
                        <span className="text-[8px] font-semibold text-muted-foreground">
                          +{dayEvents.length - 2}
                        </span>
                      )}
                    </div>
                    <div className="mt-1 space-y-0.5">
                      {dayEvents.slice(0, 2).map((event) => {
                        const meta = eventTypeMeta(event.type);
                        return (
                          <button
                            key={event.id}
                            onClick={(clickEvent) => {
                              clickEvent.stopPropagation();
                              setDetailEventId(event.id);
                            }}
                            className={cn(
                              "flex w-full items-center gap-1 truncate rounded px-1 py-0.5 text-left text-[8px] font-semibold transition-opacity hover:opacity-75",
                              meta.tint,
                              meta.text,
                            )}
                            title={event.title}
                          >
                            <span className="shrink-0">{event.emoji}</span>
                            <span className="hidden truncate sm:inline">{event.title}</span>
                          </button>
                        );
                      })}
                      {dayEvents.length > 0 && (
                        <div className="flex gap-0.5 pl-1 sm:hidden">
                          {dayEvents.slice(0, 3).map((event) => (
                            <span
                              key={event.id}
                              className="h-1 w-1 rounded-full bg-clay-400"
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
            <p className="mt-2 flex items-center gap-1.5 px-1 text-[9px] font-medium text-muted-foreground">
              <Sparkles className="h-3 w-3 text-clay-500" />
              Tap any day to add an event. Tap a coloured chip to open it.
            </p>
          </Card>

          <div>
            <div className="mb-2 flex items-center justify-between px-1">
              <h2 className="font-display text-xl tracking-[-0.02em]">
                {format(monthAnchor, "MMMM")} at a glance
              </h2>
              <span className="text-[10px] font-semibold text-muted-foreground">
                {monthEvents.length} event{monthEvents.length === 1 ? "" : "s"}
              </span>
            </div>
            {monthEvents.length === 0 ? (
              <Card className="p-4">
                <EmptyState
                  icon={CalendarDays}
                  title="A clear month"
                  description="Nothing on the calendar for this month yet. Tap a day above to start."
                  className="border-0 bg-transparent py-5"
                />
              </Card>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {monthEvents.map((event) => (
                  <EventCard
                    key={event.id}
                    event={event}
                    groupName={
                      scope.type === "all"
                        ? groups.find((group) => group.id === event.groupId)?.name
                        : undefined
                    }
                    groupEmoji={
                      scope.type === "all"
                        ? groups.find((group) => group.id === event.groupId)?.emoji
                        : undefined
                    }
                    groupColor={
                      scope.type === "all"
                        ? groups.find((group) => group.id === event.groupId)?.color
                        : undefined
                    }
                    spend={eventSpend(workspace, event.id)}
                    checklist={eventChecklist(workspace, event.id)}
                    currency={currency}
                    onOpen={() => setDetailEventId(event.id)}
                    muted={isEventPast(event.date, event.endDate)}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 px-1 text-[10px] font-medium text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <Users className="h-3 w-3" />
          {upcoming.length} ahead · {past.length} behind
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Sparkles className="h-3 w-3 text-clay-500" />
          Budgets and checklists travel with each event
        </span>
      </div>

      <EventDialog
        open={eventOpen}
        onOpenChange={setEventOpen}
        defaultDate={defaultDate}
        defaultGroupId={defaultGroup}
      />
      <EventDetailDialog
        event={detailEvent}
        onClose={() => setDetailEventId(null)}
        onLogExpense={logExpense}
        onRequestDelete={requestDelete}
      />
      <TransactionDialog
        open={txnOpen}
        onOpenChange={(open) => {
          setTxnOpen(open);
          if (!open) setExpenseEvent(null);
        }}
        defaultGroupId={expenseEvent?.groupId ?? defaultGroup}
        initialEventId={expenseEvent?.id}
        initialType="expense"
      />
      <ConfirmDialog
        open={Boolean(deleteEventId)}
        onOpenChange={(open) => {
          if (!open) setDeleteEventId(null);
        }}
        title={`Delete “${deleteTarget?.title ?? "this event"}”?`}
        description="The event and its checklist will be removed for everyone in the space. Logged expenses stay in Finances."
        confirmLabel="Delete event"
        pending={deleteEvent.isPending}
        onConfirm={handleDelete}
      />
    </div>
  );
}

function MiniStat({
  icon: Icon,
  tint,
  label,
  value,
  hint,
}: {
  icon: React.ElementType;
  tint: string;
  label: string;
  value: string;
  hint: string;
}) {
  return (
    <Card className="p-3.5">
      <div className="flex items-start justify-between">
        <div className={cn("grid h-8 w-8 place-items-center rounded-xl", tint)}>
          <Icon className="h-3.5 w-3.5" />
        </div>
      </div>
      <p className="mt-3 text-[8px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
        {label}
      </p>
      <p className="mt-0.5 font-display text-2xl leading-none tracking-[-0.02em] text-forest-950">
        {value}
      </p>
      <p className="mt-1 line-clamp-1 text-[9px] font-medium text-muted-foreground">{hint}</p>
    </Card>
  );
}

function EventCard({
  event,
  groupName,
  groupEmoji,
  groupColor,
  spend,
  checklist,
  currency,
  onOpen,
  muted = false,
}: {
  event: LifeEvent;
  groupName?: string;
  groupEmoji?: string;
  groupColor?: string;
  spend: number;
  checklist: { done: boolean }[];
  currency: string;
  onOpen: () => void;
  muted?: boolean;
}) {
  const meta = eventTypeMeta(event.type);
  const date = parseISO(event.date);
  const done = checklist.filter((item) => item.done).length;
  const budgetProgress = event.budget ? percent(spend, event.budget) : 0;
  const days = daysUntil(event.date);
  const soon = days >= 0 && days <= 7;
  const group = groupColorMeta(groupColor ?? "sage");

  return (
    <button
      onClick={onOpen}
      className={cn(
        "group relative flex h-full flex-col overflow-hidden rounded-3xl border border-border/80 bg-card p-4 text-left shadow-soft transition-all hover:-translate-y-0.5 hover:border-forest-300 hover:shadow-md",
        muted && "opacity-80 hover:opacity-100",
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className={cn("grid h-11 w-11 shrink-0 place-items-center rounded-2xl text-lg", meta.tint)}>
          {event.emoji}
        </div>
        <div className="flex flex-col items-end gap-1">
          <span
            className={cn(
              "rounded-full px-2 py-0.5 text-[9px] font-bold",
              soon
                ? "bg-clay-100 text-clay-700"
                : muted
                  ? "bg-muted text-muted-foreground"
                  : "bg-forest-100 text-forest-700",
            )}
          >
            {eventCountdownLabel(event.date, event.endDate)}
          </span>
          {groupName && (
            <span
              className="max-w-[130px] truncate rounded-full px-2 py-0.5 text-[8px] font-bold"
              style={{ backgroundColor: group?.soft, color: group?.ink }}
            >
              {groupEmoji} {groupName}
            </span>
          )}
        </div>
      </div>

      <div className="mt-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className={cn("rounded-full px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-wider", meta.tint, meta.text)}>
            {meta.label}
          </span>
          <span className="text-[9px] font-medium text-muted-foreground">
            {format(date, "d MMM yyyy")}
          </span>
        </div>
        <h3 className="mt-1.5 font-display text-xl leading-tight tracking-[-0.01em] text-forest-950">
          {event.title}
        </h3>
        {event.location && (
          <p className="mt-0.5 flex items-center gap-1 truncate text-[10px] text-muted-foreground">
            <MapPin className="h-2.5 w-2.5 shrink-0" />
            {event.location}
          </p>
        )}
      </div>

      <div className="mt-auto space-y-2 border-t border-border/60 pt-3">
        {event.budget ? (
          <div>
            <div className="flex items-center justify-between text-[9px] font-semibold text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <Wallet className="h-2.5 w-2.5" />
                {formatCurrency(spend, currency, { compact: true })} of{" "}
                {formatCurrency(event.budget, currency, { compact: true })}
              </span>
              <span>{budgetProgress}%</span>
            </div>
            <Progress
              value={budgetProgress}
              className="mt-1 h-1 bg-cream-200"
              aria-label={`Budget used for ${event.title}`}
            />
          </div>
        ) : (
          <div className="flex items-center gap-1.5 text-[9px] font-medium text-muted-foreground">
            <Wallet className="h-2.5 w-2.5" />
            No budget set · {formatCurrency(spend, currency, { compact: true })} logged
          </div>
        )}

        <div className="flex items-center gap-1.5 text-[9px] font-medium text-muted-foreground">
          <Check className="h-2.5 w-2.5 text-forest-600" />
          {checklist.length
            ? `${done} of ${checklist.length} checklist items ready`
            : "No checklist yet"}
          <ChevronRight className="ml-auto h-3 w-3 opacity-0 transition-opacity group-hover:opacity-100" />
        </div>
      </div>
    </button>
  );
}

function EventsSkeleton() {
  return (
    <div>
      <div className="space-y-3 pb-6">
        <Skeleton className="h-3 w-44" />
        <Skeleton className="h-10 w-[480px] max-w-full" />
        <Skeleton className="h-4 w-full max-w-xl" />
      </div>
      <div className="grid gap-4 xl:grid-cols-[1.35fr_1fr]">
        <Skeleton className="h-[290px] rounded-3xl" />
        <div className="grid grid-cols-2 gap-3">
          {[0, 1, 2, 3].map((item) => (
            <Skeleton key={item} className="h-[140px] rounded-3xl" />
          ))}
        </div>
      </div>
      <Skeleton className="mt-5 h-[60px] rounded-3xl" />
      <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((item) => (
          <Skeleton key={item} className="h-[220px] rounded-3xl" />
        ))}
      </div>
    </div>
  );
}
