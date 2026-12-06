"use client";

import React, { useEffect, useRef, useState } from "react";
import DailyIframe, { type DailyCall } from "@daily-co/daily-js";

interface LiveRoomProps {
  roomUrl: string;
  token: string;
  onLeave?: () => void;
}

const THEME = {
  colors: {
    accent: "#2563eb",
    accentText: "#ffffff",
    background: "#0b1220",
    backgroundAccent: "#111a2e",
    baseText: "#f8fafc",
    border: "#1e293b",
    mainAreaBg: "#060b16",
    mainAreaBgAccent: "#111a2e",
    mainAreaText: "#f8fafc",
    supportiveText: "#94a3b8",
  },
};

/** Daily's error codes in words people can act on */
function friendlyDailyError(message?: string): string {
  const msg = message || "";
  if (msg.includes("account-missing-payment-method")) {
    return "The live classroom account needs a payment method before classes can start. Please ask the administrator to add one in the Daily dashboard (Billing).";
  }
  if (msg.includes("exp-room") || msg.includes("nbf-room")) return "This class is not open at the moment.";
  if (msg.includes("meeting-full")) return "This class is full.";
  return msg || "The classroom connection failed. Please try again.";
}

/**
 * The classroom: Daily Prebuilt (video grid, chat, screen share, hand raising,
 * participant list) embedded in the page. Students start muted with the camera
 * off and switch them on themselves; hosts (room owners) can mute or remove
 * anyone and start a cloud recording from the call's own menu.
 */
export function LiveRoom({ roomUrl, token, onLeave }: LiveRoomProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const onLeaveRef = useRef(onLeave);
  useEffect(() => {
    onLeaveRef.current = onLeave;
  });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    let cancelled = false;
    let failed = false;
    let call: DailyCall | null = null;

    const open = async () => {
      // Only one Daily frame may exist at a time. A previous one (e.g. React mounting the
      // page twice in development) must be fully destroyed before the next is created.
      const previous = DailyIframe.getCallInstance();
      if (previous) await previous.destroy();
      if (cancelled) return;

      call = DailyIframe.createFrame(container, {
        showLeaveButton: true,
        showFullscreenButton: true,
        iframeStyle: { width: "100%", height: "100%", border: "0", borderRadius: "16px" },
        theme: THEME,
      });
      call
        .on("joined-meeting", () => {
          // Being in a class counts as activity: the LMS signs people out after 15 minutes in a
          // hidden tab unless media is playing, which would throw a student out of a long class.
          window.dispatchEvent(new Event("citech:media-playing"));
        })
        .on("left-meeting", () => {
          // A frame closed by this page (unmount), or one that failed, is not the user leaving
          if (cancelled || failed) return;
          window.dispatchEvent(new Event("citech:media-paused"));
          onLeaveRef.current?.();
        })
        .on("error", (ev) => {
          failed = true;
          setError(friendlyDailyError(ev?.errorMsg));
        });

      try {
        await call.join({ url: roomUrl, token });
      } catch (err) {
        failed = true;
        if (!cancelled) setError(friendlyDailyError(err instanceof Error ? err.message : undefined));
      }
    };
    open();

    return () => {
      cancelled = true;
      window.dispatchEvent(new Event("citech:media-paused"));
      call?.destroy().catch(() => undefined);
    };
  }, [roomUrl, token]);

  return (
    <div className="flex flex-col gap-3">
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300">
          {error}
        </div>
      )}
      {/* A real height (not just a minimum): Daily's frame is sized at 100% of this box */}
      <div
        ref={containerRef}
        className="h-[calc(100dvh-10rem)] min-h-[480px] w-full overflow-hidden rounded-2xl bg-slate-950 [&>iframe]:block [&>iframe]:h-full [&>iframe]:w-full"
      />
    </div>
  );
}
