"use client";

import { useEffect } from "react";
import { nativePlugin } from "@/lib/app/native-client";
import { OFFLINE_PACK_KEY, OFFLINE_QUEUE_KEY, packNeedsRefresh, parseQueue } from "@/lib/app/offline-pack";
import { getOfflinePack, offlineUser, sendOfflineAnswers } from "@/app/practice/offline-actions";

type Preferences = {
  get(options: { key: string }): Promise<{ value: string | null }>;
  set(options: { key: string; value: string }): Promise<void>;
  remove(options: { key: string }): Promise<void>;
};

/**
 * Offline practice in the phone app (task 32.5). Each time the app loads the site while
 * signed in, it sends answers given on the offline screen, then saves a fresh set of
 * questions on the phone if the saved one is missing, old or someone else's. Renders
 * nothing; does nothing in a browser.
 */
export function OfflineSync() {
  useEffect(() => {
    const prefs = nativePlugin<Preferences>("Preferences");
    if (!prefs) return;
    void (async () => {
      try {
        const user = await offlineUser();
        if (!user) return;

        // Answers given offline go first. Once they're in, the saved questions are
        // replaced, so the next offline session brings new ones.
        let sentSome = false;
        const { value: queued } = await prefs.get({ key: OFFLINE_QUEUE_KEY });
        if (parseQueue(queued).length > 0) {
          const sent = await sendOfflineAnswers(queued);
          if (sent.ok) {
            await prefs.remove({ key: OFFLINE_QUEUE_KEY });
            sentSome = true;
          }
        }

        const { value: saved } = await prefs.get({ key: OFFLINE_PACK_KEY });
        if (sentSome || packNeedsRefresh(saved, user, Date.now())) {
          const result = await getOfflinePack();
          if (result.ok) await prefs.set({ key: OFFLINE_PACK_KEY, value: JSON.stringify(result.pack) });
        }
      } catch (error) {
        // Offline practice is a bonus: never let it get in the way of the site.
        console.warn("Offline practice sync failed:", error);
      }
    })();
  }, []);
  return null;
}

/** On the goodbye page: the saved questions and unsent answers belonged to the deleted account. */
export function ClearOfflineData() {
  useEffect(() => {
    const prefs = nativePlugin<Preferences>("Preferences");
    if (!prefs) return;
    void prefs.remove({ key: OFFLINE_QUEUE_KEY }).catch(() => {});
    void prefs.remove({ key: OFFLINE_PACK_KEY }).catch(() => {});
  }, []);
  return null;
}
