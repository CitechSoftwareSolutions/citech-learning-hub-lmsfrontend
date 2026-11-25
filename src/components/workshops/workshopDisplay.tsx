import React from "react";
import { Badge } from "@/components/ui/Badge";
import type { WorkshopBookingStatus, WorkshopStatus } from "@/types/workshop.types";

/**
 * Workshops are held in Sri Lanka, so their date and time are always shown in the
 * venue's time zone (the same one the confirmation email uses), whatever the
 * viewer's own clock says.
 */
export const EXAM_TIMEZONE = "Asia/Colombo";

export function formatWorkshopDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", {
    timeZone: EXAM_TIMEZONE,
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatWorkshopTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-US", { timeZone: EXAM_TIMEZONE, hour: "numeric", minute: "2-digit" });
}

export function formatDateTimeShort(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("en-GB", {
    timeZone: EXAM_TIMEZONE,
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function formatFee(amount: number, currencyCode: string): string {
  if (amount === 0) return "Free";
  return `${currencyCode} ${amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/** Value for <input type="datetime-local"> from an ISO date, in the venue's time zone */
export function toVenueDateTimeInput(iso: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: EXAM_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(iso));
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}`;
}

/** ISO date from a datetime-local value entered in the venue's time zone (UTC+05:30, no DST) */
export function fromVenueDateTimeInput(value: string): string {
  return new Date(`${value}:00+05:30`).toISOString();
}

export function WorkshopStatusBadge({ status }: { status: WorkshopStatus }) {
  const variant = status === "PUBLISHED" ? "success" : status === "DRAFT" ? "neutral" : "warning";
  const label = status === "PUBLISHED" ? "Published" : status === "DRAFT" ? "Draft" : "Closed";
  return (
    <Badge variant={variant} dot>
      {label}
    </Badge>
  );
}

export function BookingStatusBadge({ status }: { status: WorkshopBookingStatus }) {
  const variant = status === "PAID" ? "success" : status === "PENDING" ? "warning" : "danger";
  const label = status === "PAID" ? "Paid" : status === "PENDING" ? "Awaiting payment" : "Payment failed";
  return <Badge variant={variant}>{label}</Badge>;
}

/** Booked / total seats as a bar, with the numbers */
export function SlotMeter({ booked, total, compact = false }: { booked: number; total: number; compact?: boolean }) {
  const pct = total > 0 ? Math.min((booked / total) * 100, 100) : 0;
  const available = Math.max(total - booked, 0);
  const full = available === 0;
  return (
    <div className={compact ? "min-w-[120px]" : "w-full"}>
      <div className="flex items-baseline justify-between gap-2 text-[11px] mb-1">
        <span className="font-semibold text-slate-700 dark:text-slate-200">
          {booked} / {total} booked
        </span>
        <span className={full ? "font-bold text-rose-600 dark:text-rose-400" : "text-slate-500 dark:text-slate-400"}>
          {full ? "Full" : `${available} left`}
        </span>
      </div>
      <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all ${full ? "bg-rose-500" : pct >= 75 ? "bg-amber-500" : "bg-primary"}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export function FeaturedBadge() {
  return <Badge variant="warning">★ Featured</Badge>;
}
