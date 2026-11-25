"use client";

import React from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";

export function StudentProfileDropdown() {
  const { user } = useAuth();

  const displayName = user?.fullName || "Student";
  const initial = displayName.charAt(0).toUpperCase();

  return (
    <Link
      href="/student/settings"
      className="flex items-center gap-2 group hover:opacity-90 transition-opacity focus:outline-none select-none"
      title="View Profile & Settings"
      aria-label="View Profile & Settings"
    >
      {user?.profileImage ? (
        <div className="w-8 h-8 rounded-full overflow-hidden bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-2xs shrink-0">
          <img
            src={user.profileImage}
            alt={displayName}
            className="w-full h-full object-cover"
          />
        </div>
      ) : (
        <div className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-medium text-xs flex items-center justify-center border border-slate-200 dark:border-slate-700 shrink-0">
          <span className="font-bold text-xs text-brand-700 dark:text-brand-400">{initial}</span>
        </div>
      )}

      <div className="hidden sm:flex flex-col text-left">
        <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 leading-tight group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors truncate max-w-[150px]">
          {displayName}
        </span>
        <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium leading-none mt-0.5 truncate max-w-[150px]">
          {user?.student?.studentCode || "Student Portal"}
        </span>
      </div>
    </Link>
  );
}
