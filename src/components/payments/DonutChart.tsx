"use client";

import React, { useState } from "react";
import { AlertCircleIcon, CheckCircleIcon, ClockIcon } from "../ui/Icons";

export type DonutIcon = "success" | "pending" | "alert";

export interface DonutSegment {
  key: string;
  label: string;
  value: number;
  /** Status color: fixed meaning, always paired with the icon and label */
  color: string;
  icon: DonutIcon;
  /** Secondary line in the legend, e.g. "12 payments" */
  detail?: string;
}

interface DonutChartProps {
  segments: DonutSegment[];
  /** Big number shown in the ring when nothing is hovered */
  centerValue: string;
  centerLabel: string;
  formatValue: (value: number) => string;
  emptyText: string;
  ariaLabel: string;
}

const SIZE = 184;
const CENTER = SIZE / 2;
const RADIUS = 68;
const THICKNESS = 22;
const GAP = 2; // px of surface between neighbouring segments
const TRACK = "#e2e8f0";

const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

function SegmentIcon({ icon }: { icon: DonutIcon }) {
  if (icon === "success") return <CheckCircleIcon className="w-4 h-4 shrink-0" />;
  if (icon === "pending") return <ClockIcon className="w-4 h-4 shrink-0" />;
  return <AlertCircleIcon className="w-4 h-4 shrink-0" />;
}

export function DonutChart({
  segments,
  centerValue,
  centerLabel,
  formatValue,
  emptyText,
  ariaLabel,
}: DonutChartProps) {
  const [hoverKey, setHoverKey] = useState<string | null>(null);

  const total = segments.reduce((sum, s) => sum + s.value, 0);
  const visible = segments.filter((s) => s.value > 0);
  const gap = visible.length > 1 ? GAP : 0;
  const hovered = hoverKey ? segments.find((s) => s.key === hoverKey) ?? null : null;

  // Arc offsets are cumulative over the visible segments only
  let cursor = 0;
  const arcs = visible.map((segment) => {
    const length = (segment.value / total) * CIRCUMFERENCE;
    const arc = { segment, length, offset: cursor };
    cursor += length;
    return arc;
  });

  return (
    <div className="flex flex-col items-center gap-5">
      <div className="relative" style={{ width: SIZE, height: SIZE }}>
        <svg
          width={SIZE}
          height={SIZE}
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          role="img"
          aria-label={ariaLabel}
          className="block"
        >
          <circle cx={CENTER} cy={CENTER} r={RADIUS} fill="none" stroke="currentColor" className="text-slate-200 dark:text-slate-800" strokeWidth={THICKNESS} />
          {total > 0 &&
            arcs.map(({ segment, length, offset }) => {
              const isHovered = hoverKey === segment.key;
              const dimmed = hoverKey !== null && !isHovered;
              return (
                <circle
                  key={segment.key}
                  cx={CENTER}
                  cy={CENTER}
                  r={RADIUS}
                  fill="none"
                  stroke={segment.color}
                  strokeWidth={isHovered ? THICKNESS + 4 : THICKNESS}
                  strokeDasharray={`${Math.max(length - gap, 0.5)} ${CIRCUMFERENCE}`}
                  strokeDashoffset={-offset}
                  transform={`rotate(-90 ${CENTER} ${CENTER})`}
                  opacity={dimmed ? 0.45 : 1}
                  style={{ transition: "stroke-width 120ms ease, opacity 120ms ease", cursor: "pointer" }}
                  pointerEvents="stroke"
                  onPointerEnter={() => setHoverKey(segment.key)}
                  onPointerLeave={() => setHoverKey(null)}
                />
              );
            })}
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-10 pointer-events-none">
          {total === 0 ? (
            <span className="text-xs font-medium text-slate-400 dark:text-slate-500 leading-snug">No data</span>
          ) : hovered ? (
            <>
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 leading-tight">{hovered.label}</span>
              <span className="text-base font-bold text-slate-900 dark:text-white leading-tight mt-0.5">
                {formatValue(hovered.value)}
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                {((hovered.value / total) * 100).toFixed(1)}%
              </span>
            </>
          ) : (
            <>
              <span className="text-xl font-bold text-slate-900 dark:text-white leading-tight">{centerValue}</span>
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 leading-tight mt-0.5">{centerLabel}</span>
            </>
          )}
        </div>
      </div>

      {total === 0 ? (
        <p className="text-xs text-slate-500 dark:text-slate-400 text-center max-w-60">{emptyText}</p>
      ) : (
        <ul className="w-full space-y-1">
          {segments.map((segment) => {
            const pct = total > 0 ? (segment.value / total) * 100 : 0;
            return (
              <li
                key={segment.key}
                tabIndex={0}
                onPointerEnter={() => setHoverKey(segment.key)}
                onPointerLeave={() => setHoverKey(null)}
                onFocus={() => setHoverKey(segment.key)}
                onBlur={() => setHoverKey(null)}
                className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40 ${
                  hoverKey === segment.key ? "bg-slate-50 dark:bg-slate-800" : ""
                }`}
              >
                <span
                  aria-hidden="true"
                  className="w-2.5 h-2.5 rounded-sm shrink-0"
                  style={{ background: segment.color }}
                />
                <span style={{ color: segment.color }} className="flex">
                  <SegmentIcon icon={segment.icon} />
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block font-semibold text-slate-800 dark:text-slate-200 truncate">{segment.label}</span>
                  {segment.detail && <span className="block text-[11px] text-slate-500 dark:text-slate-400">{segment.detail}</span>}
                </span>
                <span className="text-right shrink-0">
                  <span className="block font-semibold text-slate-900 dark:text-white tabular-nums">
                    {formatValue(segment.value)}
                  </span>
                  <span className="block text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">{pct.toFixed(1)}%</span>
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
