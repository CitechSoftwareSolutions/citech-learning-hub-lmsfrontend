"use client";

import React from "react";
import Link from "next/link";
import { Gift } from "lucide-react";
import { PublicFreeCourse } from "@/types/course.types";

/** Header and footer framing the public, no-login free-courses pages */
export function FreeCoursesChrome({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col bg-[#f8f9fa] text-[#191c1d]">
      <header className="bg-white border-b border-slate-200/90">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <Link href="/free-courses" className="flex items-center gap-2 min-w-0">
            <span className="w-8 h-8 rounded-lg bg-[#1d4ed8] text-white flex items-center justify-center shrink-0">
              <Gift className="w-4 h-4" />
            </span>
            <span className="flex flex-col leading-tight min-w-0">
              <span className="text-sm font-bold text-slate-900 truncate">CITECH Learning Hub</span>
              <span className="text-[10px] text-slate-500 truncate">CITECH Learning Hub · Free Courses</span>
            </span>
          </Link>
          <Link
            href="/login"
            className="text-xs font-semibold text-[#1d4ed8] hover:text-[#1e40af] px-3 py-1.5 rounded-lg border border-brand-200 hover:border-brand-400 transition-colors shrink-0"
          >
            Student Login
          </Link>
        </div>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-8">{children}</main>

      <footer className="border-t border-slate-200/90 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 text-[11px] text-slate-500 text-center">
          Free courses are open to everyone. No account or login needed.
        </div>
      </footer>
    </div>
  );
}

/** Only http(s) links are rendered as join links; anything else is dropped */
export function safeExternalUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:" ? parsed.toString() : null;
  } catch {
    return null;
  }
}

/** Session time in the visitor's own locale and time zone */
export function formatSessionTime(startIso: string, endIso: string): { date: string; time: string } {
  const start = new Date(startIso);
  const end = new Date(endIso);
  const date = start.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short", year: "numeric" });
  const time = `${start.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })} – ${end.toLocaleTimeString(
    undefined,
    { hour: "2-digit", minute: "2-digit", timeZoneName: "short" }
  )}`;
  return { date, time };
}

export function isSessionLive(session: PublicFreeCourse["upcomingSessions"][number], now = Date.now()): boolean {
  return new Date(session.scheduledStartAt).getTime() <= now && now <= new Date(session.scheduledEndAt).getTime();
}
