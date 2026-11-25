"use client";

import React, { useState } from "react";
import { SegmentedControl } from "./SegmentedControl";

interface ChartCardProps {
  title: string;
  subtitle?: React.ReactNode;
  /** Toggles that change what is plotted (chart type, granularity, measure) */
  controls?: React.ReactNode;
  /** Accessible table twin of the chart; enables the Chart / Table switch */
  table?: React.ReactNode;
  /** Hold the previous render at reduced opacity while data reloads */
  isRefreshing?: boolean;
  className?: string;
  children: React.ReactNode;
}

export function ChartCard({
  title,
  subtitle,
  controls,
  table,
  isRefreshing = false,
  className = "",
  children,
}: ChartCardProps) {
  const [view, setView] = useState<"chart" | "table">("chart");

  return (
    <section
      className={`bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs p-5 flex flex-col gap-4 min-w-0 ${className}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white tracking-tight">{title}</h2>
          {subtitle && <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">{subtitle}</div>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {view === "chart" && controls}
          {table && (
            <SegmentedControl
              ariaLabel={`${title} view`}
              value={view}
              onChange={setView}
              options={[
                { value: "chart", label: "Chart" },
                { value: "table", label: "Table" },
              ]}
            />
          )}
        </div>
      </div>

      <div
        aria-busy={isRefreshing}
        className={`transition-opacity duration-200 ${isRefreshing ? "opacity-50 pointer-events-none" : ""}`}
      >
        {view === "table" && table ? table : children}
      </div>
    </section>
  );
}
