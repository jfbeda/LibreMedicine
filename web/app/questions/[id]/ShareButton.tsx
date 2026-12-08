"use client";

import { useState } from "react";
import { nativePlugin } from "@/lib/app/native-client";
import { isShareCancelled, questionShare, shareMethod, type ShareDetails } from "@/lib/app/share";

type SharePlugin = { share(options: ShareDetails & { dialogTitle?: string }): Promise<unknown> };

/**
 * "Share" on a question page (29.4): the phone's share sheet in the app, the browser's
 * where there is one, otherwise the link is copied. Only the address is shared.
 */
export function ShareButton({ questionId }: { questionId: string }) {
  const [status, setStatus] = useState("");

  async function share() {
    setStatus("");
    const details = questionShare(window.location.origin, questionId);
    const native = nativePlugin<SharePlugin>("Share");
    const method = shareMethod({
      native: native !== undefined,
      webShare: typeof navigator.share === "function",
      clipboard: typeof navigator.clipboard?.writeText === "function",
    });
    try {
      if (method === "native") await native!.share({ ...details, dialogTitle: "Share this question" });
      else if (method === "web") await navigator.share(details);
      else if (method === "copy") {
        await navigator.clipboard.writeText(details.url);
        setStatus("Link copied.");
      } else setStatus(`Copy this address to share it: ${details.url}`);
    } catch (error) {
      if (!isShareCancelled(error)) setStatus("Sharing didn't work. You can copy the address from the address bar.");
    }
  }

  return (
    <>
      <button type="button" className="link-button" onClick={share}>
        Share
      </button>
      <span role="status" className="muted">
        {status}
      </span>
    </>
  );
}
