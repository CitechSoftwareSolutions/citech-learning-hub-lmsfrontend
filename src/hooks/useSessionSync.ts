"use client";

import { useEffect, useRef } from "react";
import { UserSession } from "@/lib/auth-api";

interface SessionSyncOptions {
  user: UserSession | null;
  role: "ADMIN" | "STUDENT" | "INSTRUCTOR" | null;
  onDuplicateSession: (reason: "concurrent_tab") => void;
}

/**
 * useSessionSync manages cross-tab single session enforcement.
 * Tabs of the same user role communicate via a role-scoped BroadcastChannel.
 * Opening a second tab of the same role automatically logs out the earlier tab.
 * Admin and Student tabs operate on completely separate channels, allowing both to coexist simultaneously.
 */
export function useSessionSync({ user, role, onDuplicateSession }: SessionSyncOptions) {
  const tabIdRef = useRef<string>("");

  useEffect(() => {
    if (typeof window === "undefined" || !user || !role) return;

    if (!tabIdRef.current) {
      let existingTabId = typeof window !== "undefined" ? sessionStorage.getItem("citech_tab_instance_id") : null;
      if (!existingTabId) {
        existingTabId = Math.random().toString(36).substring(2, 9) + "_" + Date.now().toString(36);
        if (typeof window !== "undefined") {
          sessionStorage.setItem("citech_tab_instance_id", existingTabId);
        }
      }
      tabIdRef.current = existingTabId;
    }
    const currentTabId = tabIdRef.current;

    const channelName = "citech_session_hub";
    let channel: BroadcastChannel | null = null;
    const currentRole = role.toUpperCase();

    try {
      if (typeof BroadcastChannel !== "undefined") {
        channel = new BroadcastChannel(channelName);

        channel.onmessage = (event) => {
          if (!event.data) return;
          const { type, tabId, role: incomingRole } = event.data;

          // 1. Respond to ping queries from other tabs checking if this role is active
          if (type === "PING_ACTIVE_TABS") {
            channel?.postMessage({
              type: "PONG_ACTIVE_TAB",
              tabId: currentTabId,
              role: currentRole,
              userId: user.userId,
            });
            return;
          }

          // 2. If another tab of the exact same role claims the session (same or different account)
          if (type === "CLAIM_TAB" && tabId !== currentTabId && incomingRole === currentRole) {
            onDuplicateSession("concurrent_tab");
          }
        };

        // Notify other tabs that this tab has claimed active status for this role
        channel.postMessage({
          type: "CLAIM_TAB",
          tabId: currentTabId,
          role: currentRole,
          userId: user.userId,
        });
      }
    } catch (err) {
      console.warn("BroadcastChannel not supported in this browser environment:", err);
    }

    return () => {
      if (channel) {
        channel.postMessage({
          type: "RELEASE_TAB",
          tabId: currentTabId,
          role: currentRole,
          userId: user.userId,
        });
        channel.close();
      }
    };
  }, [user?.userId, role, onDuplicateSession]);
}
