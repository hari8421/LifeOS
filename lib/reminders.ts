import { Capacitor } from "@capacitor/core";
import { LocalNotifications } from "@capacitor/local-notifications";

export interface PendingReminder {
  id: number;
  title: string;
  body: string;
  at: string;
}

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
