/**
 * The daily practice reminder (29.5), only in the phone app. A local notification
 * scheduled on the phone (Capacitor's LocalNotifications plugin): nothing goes through
 * a server and nothing is stored about it outside the phone. Pure, so it's tested
 * without a phone; ReminderSetting and NotificationOpener use it.
 */
export const REMINDER_ID = 1001;
export const DEFAULT_REMINDER_TIME = "19:00";
export const REMINDER_PATH = "/practice";

export type ReminderTime = { hour: number; minute: number };
export type ReminderSetting = { enabled: boolean; time: string };

/** "07:30" → { hour: 7, minute: 30 }; anything else → null. */
export function parseReminderTime(value: string): ReminderTime | null {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value.trim());
  return match ? { hour: Number(match[1]), minute: Number(match[2]) } : null;
}

/** The setting saved on the phone, or the default (off, 19:00) if missing or broken. */
export function parseReminderSetting(raw: string | null): ReminderSetting {
  const fallback = { enabled: false, time: DEFAULT_REMINDER_TIME };
  if (!raw) return fallback;
  try {
    const value = JSON.parse(raw) as Partial<ReminderSetting>;
    const time = typeof value.time === "string" && parseReminderTime(value.time) ? value.time : DEFAULT_REMINDER_TIME;
    return { enabled: value.enabled === true, time };
  } catch {
    return fallback;
  }
}

/**
 * The notification to hand to LocalNotifications.schedule(): every day at that time,
 * opening Practise when tapped. Inexact on Android (isExactNotification: false), so
 * scheduling never opens the "Alarms & reminders" settings screen; a few minutes either
 * way is fine for a reminder.
 */
export function reminderNotification({ hour, minute }: ReminderTime) {
  return {
    id: REMINDER_ID,
    title: "Time to practise",
    body: "A few questions a day adds up. Tap to start a practice session.",
    schedule: { on: { hour, minute }, allowWhileIdle: false },
    isExactNotification: false,
    autoCancel: true,
    extra: { path: REMINDER_PATH },
  };
}

/**
 * Where to go when a notification is tapped: its `extra.path` if it's a path on this
 * site (starts with one "/"), otherwise nowhere. Stops a notification from sending the
 * app to another site.
 */
export function notificationPath(extra: unknown): string | null {
  const path = (extra as { path?: unknown } | null | undefined)?.path;
  if (typeof path !== "string" || !path.startsWith("/") || path.startsWith("//") || path.includes("\\")) return null;
  return path;
}

/** "19:00" → "7:00 pm", for the confirmation message. */
export function describeReminderTime({ hour, minute }: ReminderTime): string {
  const suffix = hour < 12 ? "am" : "pm";
  const h = hour % 12 === 0 ? 12 : hour % 12;
  return `${h}:${String(minute).padStart(2, "0")} ${suffix}`;
}
