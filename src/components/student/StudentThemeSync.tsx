"use client";

import { useEffect } from "react";
import {
  applyDomTheme,
  applyDomAccent,
  getStoredStudentTheme,
  getStoredStudentAccent,
} from "@/lib/theme-utils";

export function StudentThemeSync() {
  useEffect(() => {
    const sync = () => {
      applyDomTheme(getStoredStudentTheme());
      applyDomAccent(getStoredStudentAccent());
    };

    // Initial sync
    sync();

    // Listen for custom student theme & accent update events
    window.addEventListener("citech_student_theme_updated", sync);
    window.addEventListener("citech_student_accent_updated", sync);

    // Listen for OS system theme changes when in 'system' mode
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const handleSystemChange = () => {
      if (getStoredStudentTheme() === "system") {
        sync();
      }
    };

    if (mq.addEventListener) {
      mq.addEventListener("change", handleSystemChange);
    }

    return () => {
      window.removeEventListener("citech_student_theme_updated", sync);
      window.removeEventListener("citech_student_accent_updated", sync);
      if (mq.removeEventListener) {
        mq.removeEventListener("change", handleSystemChange);
      }
    };
  }, []);

  return null;
}
