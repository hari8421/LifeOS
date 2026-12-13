"use client";

import * as React from "react";
import { Bell, CalendarClock, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { format } from "@/lib/dates";
import {
  cancelDeviceReminder,
  deviceRemindersSupported,
  pendingDeviceReminders,
  scheduleDeviceReminder,
  type PendingReminder,
} from "@/lib/reminders";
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

function inputValue(date: Date) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

function fallbackTime() {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  date.setHours(9, 0, 0, 0);
  return inputValue(date);
}

export function ReminderDialog({
  open,
  onOpenChange,
  title,
  body,
  defaultAt,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  body: string;
  defaultAt?: string;
}) {
  const supported = deviceRemindersSupported();
  const [scheduledAt, setScheduledAt] = React.useState(fallbackTime);
  const [minAt, setMinAt] = React.useState(() => inputValue(new Date()));
  const [pending, setPending] = React.useState<PendingReminder[]>([]);
  const [saving, setSaving] = React.useState(false);
  const [loading, setLoading] = React.useState(false);

  async function loadPending() {
    if (!supported) return;
    setLoading(true);
    try {
      setPending(await pendingDeviceReminders());
    } catch {
      toast.error("Could not load scheduled reminders");
    } finally {
      setLoading(false);
    }
  }

  React.useEffect(() => {
    if (!open) return;
    setScheduledAt(defaultAt && new Date(defaultAt).getTime() > Date.now() ? defaultAt : fallbackTime());
    setMinAt(inputValue(new Date()));
    void loadPending();
  }, [open, defaultAt]);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    try {
      await scheduleDeviceReminder(title, body, new Date(scheduledAt));
      toast.success("Reminder scheduled", {
        description: `This device will notify you ${format(new Date(scheduledAt), "d MMM 'at' h:mm a")}.`,
      });
      onOpenChange(false);
    } catch (error) {
      toast.error("Could not schedule the reminder", {
        description: error instanceof Error ? error.message : "Please try again.",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleCancel(id: number) {
    try {
      await cancelDeviceReminder(id);
      setPending((items) => items.filter((item) => item.id !== id));
      toast.success("Reminder cancelled");
    } catch {
      toast.error("Could not cancel the reminder");
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-forest-100 text-forest-700">
              <CalendarClock className="h-4 w-4" />
            </span>
            Schedule a reminder
          </DialogTitle>
          <DialogDescription>
            Get a notification on this device at the chosen time—even when LifeOS is closed.
            Nothing is sent automatically to WhatsApp.
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-2xl bg-cream-50 p-3.5">
          <p className="text-[12px] font-semibold">{title}</p>
          <p className="mt-1 line-clamp-3 whitespace-pre-line text-[10px] leading-relaxed text-muted-foreground">
            {body}
          </p>
        </div>

        {supported ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="reminder-time">Date and time</Label>
              <Input
                id="reminder-time"
                type="datetime-local"
                value={scheduledAt}
                min={minAt}
                onChange={(event) => setScheduledAt(event.target.value)}
                required
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving || !scheduledAt}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Bell className="h-4 w-4" />}
                Schedule reminder
              </Button>
            </DialogFooter>
          </form>
        ) : (
          <div className="rounded-2xl border border-ochre-200 bg-ochre-50 p-3.5 text-[11px] leading-relaxed text-ochre-900">
            Scheduled device reminders are available in the Android app. You can still use
            WhatsApp sharing here to send the details yourself.
          </div>
        )}

        {supported && (
          <div className="border-t border-border/60 pt-3">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
              Scheduled on this device
            </p>
            <div className="mt-2 max-h-40 space-y-1.5 overflow-y-auto">
              {loading ? (
                <Loader2 className="mx-auto h-4 w-4 animate-spin text-muted-foreground" />
              ) : pending.length ? (
                pending.map((reminder) => (
                  <div key={reminder.id} className="flex items-center gap-2 rounded-xl bg-cream-50 px-3 py-2">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[11px] font-semibold">{reminder.title}</p>
                      <p className="text-[9px] text-muted-foreground">
                        {format(new Date(reminder.at), "d MMM yyyy · h:mm a")}
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      className="h-7 w-7 text-muted-foreground hover:text-clay-700"
                      onClick={() => void handleCancel(reminder.id)}
                      aria-label={`Cancel reminder ${reminder.title}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ))
              ) : (
                <p className="rounded-xl bg-cream-50 px-3 py-2.5 text-center text-[10px] text-muted-foreground">
                  No reminders scheduled yet.
                </p>
              )}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
