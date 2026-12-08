"use client";

import { useState } from "react";
import { nativePlugin, useNativePlugin } from "@/lib/app/native-client";
import {
  REMINDER_ID,
  describeReminderTime,
  parseReminderSetting,
  parseReminderTime,
  reminderNotification,
  type ReminderSetting as Setting,
} from "@/lib/app/reminder";

/** The few LocalNotifications methods used here (the plugin's own types aren't in web/). */
type LocalNotifications = {
  requestPermissions(): Promise<{ display: "granted" | "denied" | "prompt" | "prompt-with-rationale" }>;
  schedule(options: { notifications: ReturnType<typeof reminderNotification>[] }): Promise<unknown>;
  cancel(options: { notifications: { id: number }[] }): Promise<void>;
};

const STORAGE_KEY = "lm-reminder";

/**
 * "Remind me to practise each day" (29.5), on the Account page inside the phone app only
 * (the app provides the LocalNotifications plugin; browsers don't, so nothing shows there).
 */
export function ReminderSetting() {
  const available = useNativePlugin("LocalNotifications");
  // Mounted only once the plugin is known to exist, so the controls read the saved
  // setting in the browser, never during the server render.
  return available ? <ReminderControls /> : null;
}

function readSetting(): Setting {
  try {
    return parseReminderSetting(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    return parseReminderSetting(null);
  }
}

function saveSetting(setting: Setting) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(setting));
  } catch {
    // Storage blocked: the reminder still works, the switch just won't remember it.
  }
}

function ReminderControls() {
  const [setting, setSetting] = useState<Setting>(readSetting);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  async function apply(next: Setting) {
    const plugin = nativePlugin<LocalNotifications>("LocalNotifications");
    const time = parseReminderTime(next.time);
    if (!plugin || !time) return;
    setBusy(true);
    setStatus("");
    try {
      await plugin.cancel({ notifications: [{ id: REMINDER_ID }] });
      if (next.enabled) {
        // Only now, when the person turns it on, does the phone ask for permission.
        const permission = await plugin.requestPermissions();
        if (permission.display !== "granted") {
          const off = { ...next, enabled: false };
          setSetting(off);
          saveSetting(off);
          setStatus("Notifications are turned off for LibreMedicine. To get reminders, allow them in your phone's Settings, then try again.");
          return;
        }
        await plugin.schedule({ notifications: [reminderNotification(time)] });
        setStatus(`Done. You'll get a reminder at ${describeReminderTime(time)} each day.`);
      } else {
        setStatus("Daily reminder turned off.");
      }
      setSetting(next);
      saveSetting(next);
    } catch {
      setStatus("The reminder couldn't be changed just now. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby="daily-reminder" className="stack narrow">
      <h2 id="daily-reminder">Daily reminder</h2>
      <label className="row">
        <input
          type="checkbox"
          checked={setting.enabled}
          disabled={busy}
          onChange={(e) => apply({ ...setting, enabled: e.target.checked })}
        />
        <span>Remind me to practise each day</span>
      </label>
      <label className="field">
        <span>At</span>
        <input
          type="time"
          value={setting.time}
          disabled={busy}
          onChange={(e) => {
            const next = { ...setting, time: e.target.value };
            if (!parseReminderTime(next.time)) return;
            if (next.enabled) void apply(next);
            else {
              setSetting(next);
              saveSetting(next);
            }
          }}
        />
      </label>
      <p className="muted small">The reminder is set on this phone only. Nothing about it is sent to us.</p>
      <p role="status" className="small">
        {status}
      </p>
    </section>
  );
}
