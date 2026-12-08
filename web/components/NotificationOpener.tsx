"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { nativePlugin } from "@/lib/app/native-client";
import { notificationPath } from "@/lib/app/reminder";

type Handle = { remove(): Promise<void> | void };
type LocalNotifications = {
  addListener(
    event: "localNotificationActionPerformed",
    callback: (action: { notification?: { extra?: unknown } }) => void,
  ): Promise<Handle> | Handle;
};

/**
 * In the phone app, tapping the daily reminder (29.5) opens the page it names (Practise).
 * Capacitor keeps the tap until a listener is added, so it also works when the tap is
 * what started the app. Renders nothing; does nothing in a browser.
 */
export function NotificationOpener() {
  const router = useRouter();
  useEffect(() => {
    const plugin = nativePlugin<LocalNotifications>("LocalNotifications");
    if (!plugin) return;
    const handle = plugin.addListener("localNotificationActionPerformed", (action) => {
      const path = notificationPath(action.notification?.extra);
      if (path) router.push(path);
    });
    return () => {
      void Promise.resolve(handle).then((h) => h?.remove());
    };
  }, [router]);
  return null;
}
