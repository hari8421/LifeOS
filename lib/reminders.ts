import { Capacitor } from "@capacitor/core";
import { LocalNotifications } from "@capacitor/local-notifications";

export interface PendingReminder {
  id: number;
  title: string;
  body: string;
  at: string;
}

interface SyncableReminder {
  id: string;
  title: string;
  body: string;
  scheduledAt: string;
}

interface SharedNotificationIndexEntry {
  reminderId: string;
  at: string;
}

const SHARED_NOTIFICATION_INDEX = "lifeos.shared-notifications.v1";
const SHARED_REMINDER_EXTRA = "lifeosReminderId";

export function deviceRemindersSupported() {
  return Capacitor.isNativePlatform();
}

function notificationId(title: string, at: Date) {
  const value = `${title}-${at.toISOString()}`;
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) | 0;
  }
  return Math.abs(hash) || 1;
}

export async function scheduleDeviceReminder(title: string, body: string, at: Date) {
  if (!deviceRemindersSupported()) {
    throw new Error("Scheduled reminders are available in the Android app.");
  }
  if (at.getTime() <= Date.now()) throw new Error("Choose a time in the future.");

  const permissions = await LocalNotifications.requestPermissions();
  if (permissions.display !== "granted") {
    throw new Error("Allow notifications in Android settings to schedule reminders.");
  }

  const id = notificationId(title, at);
  await LocalNotifications.schedule({
    notifications: [
      {
        id,
        title,
        body,
        schedule: { at, allowWhileIdle: true },
      },
    ],
  });
  return id;
}

export async function pendingDeviceReminders(): Promise<PendingReminder[]> {
  if (!deviceRemindersSupported()) return [];
  const result = await LocalNotifications.getPending();
  return result.notifications
    .filter((notification) => notification.schedule?.at)
    .map((notification) => ({
      id: notification.id,
      title: notification.title,
      body: notification.body,
      at: notification.schedule!.at!.toISOString(),
    }))
    .sort((a, b) => a.at.localeCompare(b.at));
}

export async function cancelDeviceReminder(id: number) {
  if (!deviceRemindersSupported()) return;
  await LocalNotifications.cancel({ notifications: [{ id }] });
}

function readSharedNotificationIndex(): Record<string, SharedNotificationIndexEntry> {
  try {
    const raw = window.localStorage.getItem(SHARED_NOTIFICATION_INDEX);
    const parsed = raw ? JSON.parse(raw) : null;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function writeSharedNotificationIndex(index: Record<string, SharedNotificationIndexEntry>) {
  try {
    window.localStorage.setItem(SHARED_NOTIFICATION_INDEX, JSON.stringify(index));
  } catch {
    // The notification still fires; deletion cleanup just falls back to extras.
  }
}

function sharedNotificationId(reminderId: string) {
  const value = `shared:${reminderId}`;
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) | 0;
  }
  return Math.abs(hash) || 1;
}

/**
 * Mirrors the space's shared reminders into this device's OS-level alarms.
 * Every app that syncs the reminder schedules the same notification, so it
 * still fires when LifeOS is closed. A device that has not opened the app since
 * the reminder was created cannot receive it—that needs a push service.
 */
export async function syncSharedReminders(reminders: SyncableReminder[]) {
  if (!deviceRemindersSupported()) return { scheduled: 0, cancelled: 0 };

  const now = Date.now();
  const desired = new Map<
    number,
    { reminderId: string; title: string; body: string; at: Date }
  >();

  reminders.forEach((reminder) => {
    const at = new Date(reminder.scheduledAt);
    if (!Number.isFinite(at.getTime()) || at.getTime() <= now) return;
    desired.set(sharedNotificationId(reminder.id), {
      reminderId: reminder.id,
      title: reminder.title,
      body: reminder.body,
      at,
    });
  });

  const permissions = await LocalNotifications.checkPermissions();
  if (permissions.display !== "granted") {
    const requested = await LocalNotifications.requestPermissions();
    if (requested.display !== "granted") return { scheduled: 0, cancelled: 0 };
  }

  const index = readSharedNotificationIndex();
  const pending = await LocalNotifications.getPending();
  const pendingIds = new Set(pending.notifications.map((notification) => notification.id));
  const stale = new Set<number>();

  Object.entries(index).forEach(([rawId, entry]) => {
    const id = Number(rawId);
    const want = desired.get(id);
    if (!want || want.reminderId !== entry.reminderId || want.at.toISOString() !== entry.at) {
      stale.add(id);
    }
  });

  pending.notifications.forEach((notification) => {
    const reminderId = notification.extra?.[SHARED_REMINDER_EXTRA];
    if (typeof reminderId !== "string") return;
    const want = desired.get(notification.id);
    if (!want || want.reminderId !== reminderId) stale.add(notification.id);
  });

  const cancelIds = Array.from(stale).filter((id) => pendingIds.has(id));
  if (cancelIds.length) {
    await LocalNotifications.cancel({
      notifications: cancelIds.map((id) => ({ id })),
    });
  }

  const toSchedule = Array.from(desired.entries()).flatMap(([id, item]) => {
    const alreadyPending =
      pendingIds.has(id) &&
      !stale.has(id) &&
      index[id]?.at === item.at.toISOString();
    if (alreadyPending) return [];
    return [
      {
        id,
        title: item.title,
        body: item.body,
        schedule: { at: item.at, allowWhileIdle: true },
        extra: { [SHARED_REMINDER_EXTRA]: item.reminderId },
      },
    ];
  });

  if (toSchedule.length) {
    await LocalNotifications.schedule({ notifications: toSchedule });
  }

  const nextIndex: Record<string, SharedNotificationIndexEntry> = {};
  desired.forEach((item, id) => {
    nextIndex[id] = { reminderId: item.reminderId, at: item.at.toISOString() };
  });
  writeSharedNotificationIndex(nextIndex);

  return { scheduled: toSchedule.length, cancelled: cancelIds.length };
}
