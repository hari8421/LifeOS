"use client";

import * as React from "react";
import { Bell, CalendarClock, Loader2, Trash2, Users } from "lucide-react";
import { toast } from "sonner";
import { format } from "@/lib/dates";
import {
  scheduleDeviceReminder,
  deviceRemindersSupported,
} from "@/lib/reminders";
import type { ID } from "@/lib/types";
import {
  useCreateReminder,
  useDeleteReminder,
  useWorkspaceQuery,
} from "@/lib/workspace-hooks";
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
  groupId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  body: string;
  defaultAt?: string;
  groupId?: ID;
}) {
  const supported = deviceRemindersSupported();
  const { data: workspace } = useWorkspaceQuery();
  const createReminder = useCreateReminder();
  const deleteReminder = useDeleteReminder();
  const [scheduledAt, setScheduledAt] = React.useState(fallbackTime);
  const [minAt, setMinAt] = React.useState(() => inputValue(new Date()));
  const [saving, setSaving] = React.useState(false);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);

  const group = workspace?.groups.find((entry) => entry.id === groupId);
  // Personal spaces stay private, so their reminders stay on this device.
  const sharedGroupId = group?.isPersonal ? undefined : groupId;
  const activeMembers = (workspace?.members ?? []).filter(
    (member) => member.groupId === sharedGroupId && member.status === "active",
  );
  const upcoming = (workspace?.reminders ?? [])
    .filter(
      (reminder) =>
        reminder.groupId === sharedGroupId &&
        new Date(reminder.scheduledAt).getTime() > Date.now(),
    )
    .sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt));

  function creatorName(userId: string) {
    const member = workspace?.members.find((entry) => entry.userId === userId);
    return member?.name ?? "A member";
  }

  React.useEffect(() => {
    if (!open) return;
    setScheduledAt(
      defaultAt && new Date(defaultAt).getTime() > Date.now() ? defaultAt : fallbackTime(),
    );
    setMinAt(inputValue(new Date()));
  }, [open, defaultAt]);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const at = new Date(scheduledAt);
    if (!Number.isFinite(at.getTime()) || at.getTime() <= Date.now()) {
      toast.error("Choose a time in the future");
      return;
    }

    setSaving(true);
    try {
      if (sharedGroupId) {
        await createReminder.mutateAsync({
          groupId: sharedGroupId,
          title,
          body,
          scheduledAt: at.toISOString(),
        });
        onOpenChange(false);
      } else {
        await scheduleDeviceReminder(title, body, at);
        toast.success("Reminder scheduled", {
          description: `This device will notify you ${format(at, "d MMM 'at' h:mm a")}.`,
        });
        onOpenChange(false);
      }
    } catch {
      // The shared reminder hook already shows the database error.
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(reminderId: ID) {
    setDeletingId(reminderId);
    try {
      await deleteReminder.mutateAsync(reminderId);
    } catch {
      // The mutation hook shows the error.
    } finally {
      setDeletingId(null);
    }
  }

  const canSave = Boolean(sharedGroupId) || supported;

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
            {sharedGroupId
              ? "Save one reminder for the whole space. Every member's app schedules the same notification after it syncs, and it still arrives when LifeOS is closed."
              : "Get a notification on this device at the chosen time—even when LifeOS is closed. Nothing is sent automatically to WhatsApp."}
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-2xl bg-cream-50 p-3.5">
          <p className="text-[12px] font-semibold">{title}</p>
          <p className="mt-1 line-clamp-3 whitespace-pre-line text-[10px] leading-relaxed text-muted-foreground">
            {body}
          </p>
        </div>

        {sharedGroupId && (
          <div className="flex items-center gap-2 rounded-xl border border-forest-200 bg-forest-50 px-3 py-2 text-[10px] font-medium text-forest-800">
            <Users className="h-3.5 w-3.5 shrink-0" />
            Shared with {Math.max(activeMembers.length, 1)}{" "}
            {activeMembers.length === 1 ? "member" : "members"} of {group?.name ?? "this space"}
          </div>
        )}

        {canSave ? (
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
            {sharedGroupId && !supported && (
              <p className="rounded-xl border border-ochre-200 bg-ochre-50 px-3 py-2 text-[10px] leading-relaxed text-ochre-900">
                This browser can&apos;t show scheduled notifications. The reminder is saved for
                the space and each member&apos;s Android app schedules it the next time it opens
                LifeOS.
              </p>
            )}
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving || !scheduledAt}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Bell className="h-4 w-4" />}
                {sharedGroupId ? "Share reminder" : "Schedule reminder"}
              </Button>
            </DialogFooter>
          </form>
        ) : (
          <div className="rounded-2xl border border-ochre-200 bg-ochre-50 p-3.5 text-[11px] leading-relaxed text-ochre-900">
            Scheduled reminders are available in the Android app. You can still use WhatsApp
            sharing here to send the details yourself.
          </div>
        )}

        {sharedGroupId && (
          <div className="border-t border-border/60 pt-3">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
              Upcoming in {group?.name ?? "this space"}
            </p>
            <div className="mt-2 max-h-40 space-y-1.5 overflow-y-auto">
              {upcoming.length ? (
                upcoming.map((reminder) => (
                  <div
                    key={reminder.id}
                    className="flex items-center gap-2 rounded-xl bg-cream-50 px-3 py-2"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[11px] font-semibold">{reminder.title}</p>
                      <p className="text-[9px] text-muted-foreground">
                        {format(new Date(reminder.scheduledAt), "d MMM yyyy · h:mm a")} ·{" "}
                        {creatorName(reminder.createdBy)}
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      className="h-7 w-7 text-muted-foreground hover:text-clay-700"
                      disabled={deletingId === reminder.id}
                      onClick={() => void handleDelete(reminder.id)}
                      aria-label={`Delete reminder ${reminder.title}`}
                    >
                      {deletingId === reminder.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="h-3.5 w-3.5" />
                      )}
                    </Button>
                  </div>
                ))
              ) : (
                <p className="rounded-xl bg-cream-50 px-3 py-2.5 text-center text-[10px] text-muted-foreground">
                  No reminders yet. The first one you add appears here for everyone.
                </p>
              )}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
