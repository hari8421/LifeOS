"use client";

import * as React from "react";
import {
  Bell,
  CalendarHeart,
  CalendarPlus,
  Check,
  CirclePlus,
  Loader2,
  MapPin,
  MessageCircle,
  Plus,
  Sparkles,
  Trash2,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { ReminderDialog } from "@/components/reminder-dialog";
import { downloadEventCalendar } from "@/lib/calendar";
import { currencySymbol, formatCurrency } from "@/lib/currency";
import {
  daysUntil,
  eventCountdownLabel,
  isEventPast,
  formatFullDate,
  formatLongDate,
  todayISO,
} from "@/lib/dates";
import {
  EVENT_EMOJIS,
  EVENT_TYPES,
  eventTypeMeta,
  groupColorMeta,
} from "@/lib/meta";
import { useScope } from "@/lib/scope-context";
import type { EventType, LifeEvent } from "@/lib/types";
import {
  eventChecklist,
  eventSpend,
} from "@/lib/selectors";
import {
  useAddChecklistItem,
  useDeleteChecklistItem,
  useSaveEvent,
  useToggleChecklistItem,
} from "@/lib/workspace-hooks";
import { openWhatsApp } from "@/lib/share";
import { cn, percent } from "@/lib/utils";
import { Button } from "../ui/button";
import { Checkbox } from "../ui/checkbox";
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
import { Progress } from "../ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import { Textarea } from "../ui/textarea";

export function EventDialog({
  open,
  onOpenChange,
  defaultDate,
  defaultGroupId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultDate?: string;
  defaultGroupId?: string;
}) {
  const { groups, activeGroup, personalGroup, workspace } = useScope();
  const saveEvent = useSaveEvent();
  const currency = workspace?.profile.currency ?? "INR";

  const fallbackGroupId =
    defaultGroupId ??
    activeGroup?.id ??
    personalGroup?.id ??
    groups.find((group) => !group.isPersonal)?.id ??
    groups[0]?.id ??
    "";

  const [groupId, setGroupId] = React.useState(fallbackGroupId);
  const [title, setTitle] = React.useState("");
  const [type, setType] = React.useState<EventType>("function");
  const [emoji, setEmoji] = React.useState("🪔");
  const [date, setDate] = React.useState(defaultDate ?? todayISO());
  const [endDate, setEndDate] = React.useState("");
  const [location, setLocation] = React.useState("");
  const [budget, setBudget] = React.useState("");
  const [description, setDescription] = React.useState("");

  React.useEffect(() => {
    if (!open) return;
    setGroupId(fallbackGroupId);
    setTitle("");
    setType("function");
    setEmoji("🪔");
    setDate(defaultDate ?? todayISO());
    setEndDate("");
    setLocation("");
    setBudget("");
    setDescription("");
  }, [open, fallbackGroupId, defaultDate]);

  function chooseType(next: EventType) {
    setType(next);
    setEmoji(eventTypeMeta(next).emoji);
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!title.trim() || !groupId) return;
    await saveEvent.mutateAsync({
      groupId,
      title: title.trim(),
      type,
      date,
      endDate: endDate || null,
      location: location.trim() || undefined,
      description: description.trim() || undefined,
      budget: budget ? Number(budget) : null,
      emoji,
    });
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Add something to look forward to</DialogTitle>
          <DialogDescription>
            A birthday, a trip, a function at home. Give it a date, a budget and a
            checklist so nothing sneaks up on you.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-1">
          <div className="flex items-center gap-3">
            <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-cream-100 text-2xl">
              {emoji}
            </div>
            <div className="flex-1 space-y-2">
              <Label htmlFor="event-title">What&apos;s the occasion?</Label>
              <Input
                id="event-title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Rohan's 30th birthday"
                autoFocus
                required
                maxLength={80}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Kind of event</Label>
            <div className="flex flex-wrap gap-1.5">
              {EVENT_TYPES.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => chooseType(item.value)}
                  className={cn(
                    "flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[10px] font-semibold transition-all",
                    type === item.value
                      ? "border-forest-400 bg-forest-50 text-forest-900"
                      : "border-border bg-card text-muted-foreground hover:border-forest-300",
                  )}
                >
                  <span>{item.emoji}</span>
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-1">
            {EVENT_EMOJIS.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setEmoji(item)}
                className={cn(
                  "grid h-8 w-8 place-items-center rounded-lg border text-sm transition-all",
                  emoji === item
                    ? "border-forest-400 bg-forest-50"
                    : "border-transparent hover:border-border hover:bg-cream-50",
                )}
                aria-label={`Use ${item}`}
              >
                {item}
              </button>
            ))}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="event-date">Date</Label>
              <Input
                id="event-date"
                type="date"
                value={date}
                onChange={(event) => setDate(event.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="event-end-date">Ends (optional)</Label>
              <Input
                id="event-end-date"
                type="date"
                value={endDate}
                min={date}
                onChange={(event) => setEndDate(event.target.value)}
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="event-location">Location</Label>
              <Input
                id="event-location"
                value={location}
                onChange={(event) => setLocation(event.target.value)}
                placeholder="Home, Pune, Goa…"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="event-budget">Budget (optional)</Label>
              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-muted-foreground">
                  {currencySymbol(currency)}
                </span>
                <Input
                  id="event-budget"
                  type="number"
                  min="0"
                  step="100"
                  value={budget}
                  onChange={(event) => setBudget(event.target.value)}
                  className="pl-8"
                  placeholder="15,000"
                />
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Space</Label>
            <Select value={groupId} onValueChange={setGroupId}>
              <SelectTrigger>
                <SelectValue />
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

          <div className="space-y-2">
            <Label htmlFor="event-description">Notes (optional)</Label>
            <Textarea
              id="event-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="What are we celebrating? Anything to remember?"
              className="min-h-[70px]"
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saveEvent.isPending || !title.trim() || !groupId}>
              {saveEvent.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CalendarHeart className="h-4 w-4" />
              )}
              Add event
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function EventDetailDialog({
  event,
  onClose,
  onLogExpense,
  onRequestDelete,
}: {
  event: LifeEvent | null;
  onClose: () => void;
  onLogExpense: (event: LifeEvent) => void;
  onRequestDelete: (event: LifeEvent) => void;
}) {
  const { workspace, groups, scope } = useScope();
  const addChecklist = useAddChecklistItem();
  const toggleChecklist = useToggleChecklistItem();
  const deleteChecklist = useDeleteChecklistItem();
  const [newItem, setNewItem] = React.useState("");
  const [reminderOpen, setReminderOpen] = React.useState(false);

  const open = Boolean(event);
  const group = groups.find((entry) => entry.id === event?.groupId);
  const typeMeta = event ? eventTypeMeta(event.type) : null;
  const checklist = event ? eventChecklist(workspace, event.id) : [];
  const done = checklist.filter((item) => item.done).length;
  const progress = percent(done, checklist.length);
  const spend = event ? eventSpend(workspace, event.id) : 0;
  const budget = event?.budget ?? 0;
  const budgetProgress = percent(spend, budget);
  const currency = workspace?.profile.currency ?? "INR";

  React.useEffect(() => {
    if (!open) setNewItem("");
  }, [open]);

  function handleCalendarDownload() {
    if (!event) return;
    const filename = downloadEventCalendar(event, group?.name);
    toast.success("Calendar file downloaded", {
      description: `${filename} can be opened in Apple Calendar, Google Calendar or Outlook.`,
    });
  }

  function reminderText() {
    if (!event) return "";
    const pendingItems = checklist.filter((item) => !item.done);
    return [
      event.title,
      `${formatFullDate(event.date)}${event.endDate ? ` – ${formatFullDate(event.endDate)}` : ""}`,
      event.location ? `Where: ${event.location}` : "",
      group ? `Space: ${group.name}` : "",
      pendingItems.length ? `Still to prepare: ${pendingItems.map((item) => item.title).join(", ")}` : "",
    ].filter(Boolean).join("\n");
  }

  async function handleWhatsApp() {
    try {
      await openWhatsApp(reminderText());
    } catch (error) {
      toast.error("Could not open WhatsApp", {
        description: error instanceof Error ? error.message : "Please try again.",
      });
    }
  }

  async function handleAddChecklist(formEvent: React.FormEvent) {
    formEvent.preventDefault();
    if (!event || !newItem.trim()) return;
    await addChecklist.mutateAsync({ eventId: event.id, title: newItem.trim() });
    setNewItem("");
  }

  if (!event || !typeMeta) return null;

  const days = daysUntil(event.date);
  const isPast = isEventPast(event.date, event.endDate);

  return (
    <>
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <div className="flex items-start gap-3.5">
            <div
              className={cn(
                "grid h-14 w-14 shrink-0 place-items-center rounded-2xl text-2xl",
                typeMeta.tint,
              )}
            >
              {event.emoji}
            </div>
            <div className="min-w-0 flex-1 pr-6">
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider",
                    typeMeta.tint,
                    typeMeta.text,
                  )}
                >
                  {typeMeta.label}
                </span>
                {group && (
                  <span
                    className="rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider"
                    style={{
                      backgroundColor: groupColorMeta(group.color).soft,
                      color: groupColorMeta(group.color).ink,
                    }}
                  >
                    {group.emoji} {group.name}
                  </span>
                )}
                {scope.type === "all" && !group && (
                  <span className="text-[9px] font-semibold text-muted-foreground">
                    All spaces
                  </span>
                )}
              </div>
              <DialogTitle className="mt-1.5 text-[1.7rem]">{event.title}</DialogTitle>
              <DialogDescription className="mt-1">
                {formatLongDate(event.date)}
                {event.endDate ? ` – ${formatFullDate(event.endDate)}` : ""}
                {event.location ? ` · ${event.location}` : ""}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-2xl bg-cream-50 p-3">
            <p className="text-[8px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
              Countdown
            </p>
            <p
              className={cn(
                "mt-1 font-display text-lg leading-tight",
                isPast ? "text-muted-foreground" : days <= 7 ? "text-clay-700" : "text-forest-950",
              )}
            >
              {eventCountdownLabel(event.date, event.endDate)}
            </p>
          </div>
          <div className="rounded-2xl bg-cream-50 p-3">
            <p className="text-[8px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
              Checklist
            </p>
            <p className="mt-1 font-display text-lg leading-tight text-forest-950">
              {checklist.length ? `${done}/${checklist.length}` : "None yet"}
            </p>
          </div>
          <div className="rounded-2xl bg-cream-50 p-3">
            <p className="text-[8px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
              Budget
            </p>
            <p className="mt-1 font-display text-lg leading-tight text-forest-950">
              {budget ? formatCurrency(budget, currency, { compact: true }) : "Open"}
            </p>
          </div>
        </div>

        {event.description && (
          <p className="rounded-2xl border border-border/60 bg-card px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
            {event.description}
          </p>
        )}

        <div className="rounded-2xl border border-border/70 p-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <Wallet className="h-3.5 w-3.5 text-forest-700" />
              <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                Event spending
              </span>
            </div>
            <span className="text-[10px] font-semibold text-muted-foreground">
              {budget
                ? `${formatCurrency(spend, currency)} of ${formatCurrency(budget, currency)}`
                : `${formatCurrency(spend, currency)} logged`}
            </span>
          </div>
          <Progress
            value={budget ? budgetProgress : 0}
            className="mt-2.5 h-1.5 bg-cream-200"
            aria-label={`Budget used for ${event.title}`}
          />
          <div className="mt-1.5 flex items-center justify-between text-[9px] font-medium text-muted-foreground">
            <span>
              {budget
                ? spend > budget
                  ? `${formatCurrency(spend - budget, currency)} over budget`
                  : `${formatCurrency(budget - spend, currency)} left`
                : "No budget set for this event"}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 px-2 text-[10px]"
              onClick={() => onLogExpense(event)}
            >
              <Plus className="h-3 w-3" />
              Log expense
            </Button>
          </div>
        </div>

        <div className="rounded-2xl border border-border/70 p-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-clay-500" />
              <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                Checklist
              </span>
            </div>
            <span className="text-[10px] font-semibold text-muted-foreground">
              {checklist.length ? `${progress}% ready` : "Start planning"}
            </span>
          </div>
          {checklist.length > 0 && (
            <Progress
              value={progress}
              className="mt-2 h-1.5 bg-cream-200"
              aria-label={`Checklist completion for ${event.title}`}
            />
          )}

          <div className="mt-3 space-y-1">
            {checklist.map((item) => (
              <div
                key={item.id}
                className="group/check flex items-center gap-2.5 rounded-xl px-1.5 py-1.5 transition-colors hover:bg-cream-50"
              >
                <Checkbox
                  checked={item.done}
                  onCheckedChange={(checked) =>
                    toggleChecklist.mutate({ itemId: item.id, done: Boolean(checked) })
                  }
                  aria-label={`Mark ${item.title} as ${item.done ? "not done" : "done"}`}
                />
                <span
                  className={cn(
                    "min-w-0 flex-1 truncate text-[12px] font-medium",
                    item.done && "text-muted-foreground line-through decoration-forest-400/60",
                  )}
                >
                  {item.title}
                </span>
                <button
                  onClick={() => deleteChecklist.mutate(item.id)}
                  className="rounded-full p-1 text-muted-foreground/60 opacity-100 transition-all hover:bg-clay-50 hover:text-clay-700 focus-visible:opacity-100 group-focus-within/check:opacity-100 sm:opacity-0 sm:group-hover/check:opacity-100"
                  aria-label={`Delete ${item.title}`}
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))}
            {checklist.length === 0 && (
              <p className="rounded-xl bg-cream-50 px-3 py-2.5 text-center text-[10px] text-muted-foreground">
                Add the little things: cake, decorations, a gift, a cab.
              </p>
            )}
          </div>

          <form onSubmit={handleAddChecklist} className="mt-2 flex items-center gap-2">
            <Input
              value={newItem}
              onChange={(event) => setNewItem(event.target.value)}
              placeholder="Add a checklist item…"
              className="h-9 bg-cream-50 text-[11px]"
            />
            <Button
              type="submit"
              size="sm"
              variant="outline"
              disabled={addChecklist.isPending || !newItem.trim()}
            >
              {addChecklist.isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Plus className="h-3.5 w-3.5" />
              )}
              Add
            </Button>
          </form>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-border/60 pt-3">
          {event.location && (
            <span className="inline-flex items-center gap-1 text-[10px] font-medium text-muted-foreground">
              <MapPin className="h-3 w-3" />
              {event.location}
            </span>
          )}
          {event.endDate && (
            <span className="text-[10px] font-medium text-muted-foreground">
              Ends {formatFullDate(event.endDate)}
            </span>
          )}
          <Button type="button" size="sm" variant="ghost" onClick={() => setReminderOpen(true)}>
            <Bell className="h-4 w-4" />
            Remind me
          </Button>
          <Button type="button" size="sm" variant="ghost" onClick={() => void handleWhatsApp()}>
            <MessageCircle className="h-4 w-4" />
            WhatsApp
          </Button>
          <div className="ml-auto flex items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              className="text-clay-700 hover:bg-clay-50 hover:text-clay-800"
              onClick={() => onRequestDelete(event)}
            >
              <Trash2 className="h-4 w-4" />
              Delete
            </Button>
            <Button type="button" variant="outline" onClick={handleCalendarDownload}>
              <CalendarPlus className="h-4 w-4" />
              Add to calendar
            </Button>
            <Button type="button" variant="outline" onClick={() => onLogExpense(event)}>
              <Wallet className="h-4 w-4" />
              Log expense
            </Button>
            <Button type="button" onClick={onClose}>
              <Check className="h-4 w-4" />
              Done
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
    <ReminderDialog
      open={reminderOpen}
      onOpenChange={setReminderOpen}
      title={`Event reminder · ${event.title}`}
      body={reminderText()}
      defaultAt={`${event.date}T09:00`}
      groupId={event.groupId}
    />
    </>
  );
}
