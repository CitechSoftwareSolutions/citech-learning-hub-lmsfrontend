"use client";

import { useEffect } from "react";
import {
  applyDomTheme,
  applyDomAccent,
  getStoredAdminTheme,
  getStoredAdminAccent,
} from "@/lib/theme-utils";

export function AdminThemeSync() {
  useEffect(() => {
    const sync = () => {
      applyDomTheme(getStoredAdminTheme());
      applyDomAccent(getStoredAdminAccent());
    };

    // Initial sync
    sync();

    // Listen for custom admin theme & accent update events
    window.addEventListener("citech_admin_theme_updated", sync);
    window.addEventListener("citech_admin_accent_updated", sync);

    // Listen for OS system theme changes when in 'system' mode
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const handleSystemChange = () => {
      if (getStoredAdminTheme() === "system") {
        sync();
      }
    };

    if (mq.addEventListener) {
      mq.addEventListener("change", handleSystemChange);
    }

    return () => {
      window.removeEventListener("citech_admin_theme_updated", sync);
      window.removeEventListener("citech_admin_accent_updated", sync);
      if (mq.removeEventListener) {
        mq.removeEventListener("change", handleSystemChange);
      }
    };
  }, []);

  return null;
}
