"use client";

import * as React from "react";
import { App } from "@capacitor/app";
import { useAuth } from "@/lib/auth-context";
import { deviceRemindersSupported, syncSharedReminders } from "@/lib/reminders";
import { useWorkspaceQuery } from "@/lib/workspace-hooks";

/**
 * Keeps this device's scheduled notifications in step with the reminders saved
 * in the user's spaces. Runs when the workspace loads or changes, when the app
 * returns to the foreground, and periodically while it stays open.
 */
export function SharedReminderSync() {
  const { user } = useAuth();
  const { data: workspace } = useWorkspaceQuery();
  const reminders = React.useMemo(() => workspace?.reminders ?? [], [workspace?.reminders]);
  const reminderRef = React.useRef(reminders);
  reminderRef.current = reminders;

  const ready = Boolean(workspace && user);
  const fingerprint = reminders
    .map((reminder) => `${reminder.id}:${reminder.scheduledAt}:${reminder.title}:${reminder.body}`)
    .join("|");

  React.useEffect(() => {
    if (!ready || !deviceRemindersSupported()) return;

    let cancelled = false;
    let listener: { remove: () => Promise<void> } | undefined;

    const run = () => {
      if (cancelled) return;
      void syncSharedReminders(reminderRef.current).catch(() => {
        // Quietly retry on the next realtime change, resume or interval.
      });
    };

    run();
    void App.addListener("resume", run).then((handle) => {
      listener = handle;
    });
    const interval = window.setInterval(run, 5 * 60_000);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
      void listener?.remove();
    };
  }, [ready, fingerprint, user?.id]);

  return null;
}
