"use client";

import React, { useMemo, useState } from "react";
import { TrendChartType, TrendGranularity, TrendPoint } from "../../types/payment.types";
import { formatCompact, niceScale } from "../../utils/paymentAnalytics";
import { useElementWidth } from "./useElementWidth";

/** Total SVG height, including the x-axis label band */
const HEIGHT = 264;
const MARGIN = { top: 14, right: 12, bottom: 30 };

// Chart chrome: hairline, recessive, one step off the white card surface
const SURFACE = "#ffffff";
const GRID = "#e2e8f0";
const AXIS = "#cbd5e1";
const CROSSHAIR = "#94a3b8";
const HOVER_WASH = "#f1f5f9";
const MUTED = "#64748b";

const MAX_BAR_THICKNESS = 24;
const MAX_X_LABEL_SPACING = 72;

interface PaymentTrendChartProps {
  points: TrendPoint[];
  chartType: TrendChartType;
  granularity: TrendGranularity;
  formatMoney: (amount: number) => string;
}

/** Column with a 4px rounded data-end and a square baseline */
function barPath(x: number, y: number, width: number, height: number): string {
  const r = Math.min(4, width / 2, height);
  return [
    `M${x},${y + height}`,
    `L${x},${y + r}`,
    `Q${x},${y} ${x + r},${y}`,
    `L${x + width - r},${y}`,
    `Q${x + width},${y} ${x + width},${y + r}`,
    `L${x + width},${y + height}`,
    "Z",
  ].join(" ");
}

export function PaymentTrendChart({
  points,
  chartType,
  granularity,
  formatMoney,
}: PaymentTrendChartProps) {
  const { ref, width } = useElementWidth<HTMLDivElement>();
  const [active, setActive] = useState<number | null>(null);

  const n = points.length;

  const { scale, tickLabels, left } = useMemo(() => {
    const max = points.reduce((m, p) => (p.amount > m ? p.amount : m), 0);
    const niceTicks = niceScale(max);
    const labels = niceTicks.ticks.map(formatCompact);
    const widest = labels.reduce((m, l) => Math.max(m, l.length), 1);
    return { scale: niceTicks, tickLabels: labels, left: Math.max(36, widest * 6.6 + 14) };
  }, [points]);

  const plotW = Math.max(width - left - MARGIN.right, 10);
  const plotH = HEIGHT - MARGIN.top - MARGIN.bottom;
  const band = plotW / Math.max(n, 1);
  const baseline = MARGIN.top + plotH;

  const xCenter = (i: number) => left + (i + 0.5) * band;
  const yOf = (value: number) => MARGIN.top + plotH - (value / scale.max) * plotH;

  const activeIdx = active !== null && active < n ? active : null;
  const activePoint = activeIdx !== null ? points[activeIdx] : null;

  // Thin the x labels so they never collide
  const maxLabels = Math.max(2, Math.floor(plotW / MAX_X_LABEL_SPACING));
  const labelStep = Math.max(1, Math.ceil(n / maxLabels));

  const linePath = points
    .map((p, i) => `${i === 0 ? "M" : "L"}${xCenter(i).toFixed(1)},${yOf(p.amount).toFixed(1)}`)
    .join(" ");
  const areaPath =
    n > 1 ? `${linePath} L${xCenter(n - 1).toFixed(1)},${baseline} L${xCenter(0).toFixed(1)},${baseline} Z` : "";

  const barThickness = Math.min(MAX_BAR_THICKNESS, Math.max(1, band - 4));

  const handlePointer = (event: React.PointerEvent<SVGRectElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const idx = Math.floor(((event.clientX - rect.left) / rect.width) * n);
    setActive(Math.min(n - 1, Math.max(0, idx)));
  };

  const handleKeyDown = (event: React.KeyboardEvent<SVGSVGElement>) => {
    if (n === 0) return;
    const current = activeIdx ?? (event.key === "ArrowLeft" ? n : -1);
    switch (event.key) {
      case "ArrowRight":
        setActive(Math.min(n - 1, current + 1));
        break;
      case "ArrowLeft":
        setActive(Math.max(0, current - 1));
        break;
      case "Home":
        setActive(0);
        break;
      case "End":
        setActive(n - 1);
        break;
      case "Escape":
        setActive(null);
        return;
      default:
        return;
    }
    event.preventDefault();
  };

  const tooltipLeft = activeIdx !== null ? Math.min(Math.max(xCenter(activeIdx), 96), width - 96) : 0;
  const unit = granularity === "day" ? "day" : "month";

  return (
    <div ref={ref} className="relative w-full">
      <svg
        width={width}
        height={HEIGHT}
        viewBox={`0 0 ${width} ${HEIGHT}`}
        role="img"
        aria-label={`${chartType === "bar" ? "Bar" : "Line"} chart of successful collections per ${unit}. Use the left and right arrow keys to inspect each ${unit}, or switch to Table view.`}
        tabIndex={0}
        onKeyDown={handleKeyDown}
        onFocus={() => setActive((prev) => prev ?? Math.max(n - 1, 0))}
        onBlur={() => setActive(null)}
        className="block rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40"
      >
        {/* Gridlines + y-axis ticks */}
        {scale.ticks.map((tick, i) => {
          const y = yOf(tick);
          return (
            <g key={tick}>
              <line
                x1={left}
                x2={left + plotW}
                y1={y}
                y2={y}
                stroke="currentColor"
                className={i === 0 ? "text-slate-300 dark:text-slate-700" : "text-slate-200 dark:text-slate-800"}
                strokeWidth={1}
              />
              <text
                x={left - 8}
                y={y}
                textAnchor="end"
                dominantBaseline="middle"
                fontSize={11}
                className="fill-slate-400 dark:fill-slate-500"
                style={{ fontVariantNumeric: "tabular-nums" }}
              >
                {tickLabels[i]}
              </text>
            </g>
          );
        })}

        {/* Hover wash behind the active column */}
        {activeIdx !== null && (
          <rect
            x={left + activeIdx * band}
            y={MARGIN.top}
            width={band}
            height={plotH}
            className="fill-slate-100/70 dark:fill-slate-800/50"
            opacity={chartType === "bar" ? 0.9 : 0}
          />
        )}

        {chartType === "bar" &&
          points.map((p, i) => {
            if (p.amount <= 0) return null;
            const h = Math.max(1, (p.amount / scale.max) * plotH);
            const x = xCenter(i) - barThickness / 2;
            return (
              <path
                key={p.key}
                d={barPath(x, baseline - h, barThickness, h)}
                style={{ fill: i === activeIdx ? "var(--primary-hover)" : "var(--primary)" }}
              />
            );
          })}

        {chartType === "line" && n > 0 && (
          <g>
            {areaPath && <path d={areaPath} style={{ fill: "var(--primary)" }} fillOpacity={0.1} />}
            {n > 1 && (
              <path
                d={linePath}
                fill="none"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{ stroke: "var(--primary)" }}
              />
            )}
            {activeIdx !== null && (
              <line
                x1={xCenter(activeIdx)}
                x2={xCenter(activeIdx)}
                y1={MARGIN.top}
                y2={baseline}
                stroke={CROSSHAIR}
                strokeWidth={1}
              />
            )}
            {/* End dot always; hovered dot on interaction. 2px surface ring keeps them legible. */}
            {Array.from(new Set([n - 1, ...(activeIdx !== null ? [activeIdx] : [])])).map((i) => (
              <g key={i}>
                <circle cx={xCenter(i)} cy={yOf(points[i].amount)} r={6} className="fill-white dark:fill-slate-900" />
                <circle
                  cx={xCenter(i)}
                  cy={yOf(points[i].amount)}
                  r={4}
                  style={{ fill: "var(--primary)" }}
                />
              </g>
            ))}
          </g>
        )}

        {/* X labels */}
        {points.map((p, i) =>
          i % labelStep === 0 ? (
            <text
              key={p.key}
              x={xCenter(i)}
              y={baseline + 18}
              textAnchor="middle"
              fontSize={11}
              className="fill-slate-400 dark:fill-slate-500"
            >
              {p.label}
            </text>
          ) : null
        )}

        {/* Hit layer: the whole plot area, far larger than any mark */}
        <rect
          x={left}
          y={MARGIN.top}
          width={plotW}
          height={plotH}
          fill="transparent"
          style={{ touchAction: "pan-y", cursor: "crosshair" }}
          onPointerMove={handlePointer}
          onPointerDown={handlePointer}
          onPointerLeave={() => setActive(null)}
        />
      </svg>

      {activePoint && (
        <div
          role="status"
          className="absolute z-10 pointer-events-none -translate-x-1/2 rounded-lg bg-slate-900 text-white shadow-lg px-3 py-2 text-[11px] whitespace-nowrap"
          style={{ left: tooltipLeft, top: 0 }}
        >
          <div className="text-slate-300">{activePoint.fullLabel}</div>
          <div className="mt-1 flex items-center gap-2">
            <span
              aria-hidden="true"
              className="inline-block w-3 h-0.5 rounded"
              style={{ background: "var(--primary-container)" }}
            />
            <span className="text-sm font-bold">{formatMoney(activePoint.amount)}</span>
          </div>
          <div className="text-slate-300 mt-0.5">
            {activePoint.count} successful payment{activePoint.count === 1 ? "" : "s"}
          </div>
        </div>
      )}
    </div>
  );
}

interface TrendTableProps {
  points: TrendPoint[];
  granularity: TrendGranularity;
  formatMoney: (amount: number) => string;
}

/** Accessible table twin of the trend chart */
export function TrendTable({ points, granularity, formatMoney }: TrendTableProps) {
  const totalAmount = points.reduce((sum, p) => sum + p.amount, 0);
  const totalCount = points.reduce((sum, p) => sum + p.count, 0);

  return (
    <div className="max-h-72 overflow-auto rounded-lg border border-slate-200/80 dark:border-slate-800">
      <table className="w-full text-left text-xs">
        <thead className="sticky top-0 bg-slate-50 dark:bg-slate-800 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          <tr>
            <th className="py-2 px-3">{granularity === "day" ? "Date" : "Month"}</th>
            <th className="py-2 px-3 text-right">Payments</th>
            <th className="py-2 px-3 text-right">Collected</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
          {points.map((p) => (
            <tr key={p.key}>
              <td className="py-1.5 px-3">{p.fullLabel}</td>
              <td className="py-1.5 px-3 text-right tabular-nums">{p.count}</td>
              <td className="py-1.5 px-3 text-right tabular-nums">{formatMoney(p.amount)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot className="sticky bottom-0 bg-slate-50 dark:bg-slate-800 font-bold text-slate-900 dark:text-white">
          <tr>
            <td className="py-2 px-3">Total</td>
            <td className="py-2 px-3 text-right tabular-nums">{totalCount}</td>
            <td className="py-2 px-3 text-right tabular-nums">{formatMoney(totalAmount)}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
