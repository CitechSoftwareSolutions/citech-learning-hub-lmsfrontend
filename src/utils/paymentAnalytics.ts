/**
 * Pure helpers for the admin Payments module: date ranges, formatting,
 * KPI aggregation, chart series and table filtering/sorting.
 * Everything here is deterministic and free of React / browser globals.
 */
import {
  BreakdownItem,
  DateRange,
  PaymentKpis,
  PaymentRecord,
  PaymentStatus,
  RangePreset,
  TrendGranularity,
  TrendPoint,
} from "../types/payment.types";

/* ------------------------------------------------------------------ */
/* Formatting                                                          */
/* ------------------------------------------------------------------ */

export const DEFAULT_CURRENCY_SYMBOL = "Rs.";

export function formatMoney(
  amount: number | null | undefined,
  symbol: string = DEFAULT_CURRENCY_SYMBOL,
  decimals: 0 | 2 = 2
): string {
  const value = typeof amount === "number" && Number.isFinite(amount) ? amount : 0;
  return `${symbol} ${value.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

/** Stat-card money: drop decimals once the figure gets long */
export function formatMoneyCard(amount: number | null | undefined, symbol: string): string {
  const value = typeof amount === "number" && Number.isFinite(amount) ? amount : 0;
  return formatMoney(value, symbol, Math.abs(value) >= 100000 ? 0 : 2);
}

/** Compact axis figure: 950 → "950", 12500 → "12.5K", 3400000 → "3.4M" */
export function formatCompact(value: number): string {
  const abs = Math.abs(value);
  const trim = (n: number) => String(Number(n.toFixed(1)));
  if (abs >= 1_000_000_000) return `${trim(value / 1_000_000_000)}B`;
  if (abs >= 1_000_000) return `${trim(value / 1_000_000)}M`;
  if (abs >= 1_000) return `${trim(value / 1_000)}K`;
  return String(Number(value.toFixed(2)));
}

export function formatPercent(value: number | null | undefined, digits = 0): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "—";
  return `${value.toFixed(digits)}%`;
}

export const STATUS_LABELS: Record<PaymentStatus, string> = {
  SUCCESS: "Successful",
  PENDING: "Pending",
  FAILED: "Failed",
};

/* ------------------------------------------------------------------ */
/* Dates                                                               */
/* ------------------------------------------------------------------ */

const DATE_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;

const pad2 = (n: number) => String(n).padStart(2, "0");

/** Local calendar date as YYYY-MM-DD */
export function toDateKey(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

/** Local calendar month as YYYY-MM */
export function toMonthKey(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}`;
}

/** YYYY-MM-DD → Date at local midnight */
export function parseDateKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 0, 0, 0, 0);
}

function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

export function getPresetRange(
  preset: Exclude<RangePreset, "custom">,
  now: Date = new Date()
): DateRange {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const to = toDateKey(today);
  switch (preset) {
    case "today":
      return { from: to, to };
    case "7d":
      return { from: toDateKey(addDays(today, -6)), to };
    case "30d":
      return { from: toDateKey(addDays(today, -29)), to };
    case "90d":
      return { from: toDateKey(addDays(today, -89)), to };
    case "month":
      return { from: toDateKey(new Date(today.getFullYear(), today.getMonth(), 1)), to };
    case "year":
      return { from: toDateKey(new Date(today.getFullYear(), 0, 1)), to };
  }
}

export function isValidRange(range: DateRange): boolean {
  return DATE_KEY_RE.test(range.from) && DATE_KEY_RE.test(range.to) && range.from <= range.to;
}

/** Inclusive number of calendar days in the range */
export function rangeDayCount(range: DateRange): number {
  if (!isValidRange(range)) return 0;
  const ms = parseDateKey(range.to).getTime() - parseDateKey(range.from).getTime();
  return Math.round(ms / 86_400_000) + 1;
}

/** The whole of both end days, expressed as ISO timestamps for the API */
export function rangeToApiParams(range: DateRange): { startDate: string; endDate: string } {
  const start = parseDateKey(range.from);
  const end = parseDateKey(range.to);
  end.setHours(23, 59, 59, 999);
  return { startDate: start.toISOString(), endDate: end.toISOString() };
}

const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAYS_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/* ------------------------------------------------------------------ */
/* Dimension helpers (course / method)                                 */
/* ------------------------------------------------------------------ */

export function normalizeMethod(method: string | null | undefined): string {
  const trimmed = (method || "").trim();
  return trimmed || "Unspecified";
}

/** A workshop or mock exam booking rather than a course payment */
export function isEventPayment(payment: PaymentRecord): boolean {
  return payment.source === "WORKSHOP" || payment.source === "MOCK_EXAM";
}

/** Stable key for a row: bookings have no paymentId */
export function paymentKey(payment: PaymentRecord): string {
  return payment.id ?? `PAY-${payment.paymentId}`;
}

/** How a payment is labelled: PAY-12 for courses, WS-12 / MX-7 for event bookings */
export function paymentRefLabel(payment: PaymentRecord): string {
  if (payment.source === "WORKSHOP") return `WS-${payment.booking?.bookingId ?? payment.id}`;
  if (payment.source === "MOCK_EXAM") return `MX-${payment.booking?.bookingId ?? payment.id}`;
  return `PAY-${payment.paymentId}`;
}

/** "Courses", "Workshops" or "Mock exams" */
export function sourceLabel(payment: PaymentRecord): string {
  if (payment.source === "WORKSHOP") return "Workshops";
  if (payment.source === "MOCK_EXAM") return "Mock exams";
  return "Courses";
}

export function courseNameOf(payment: PaymentRecord): string {
  // A booking is not attached to a course, so it is reported as its own product line
  if (isEventPayment(payment)) return sourceLabel(payment);
  return (payment.enrollment.courseName || "").trim() || "Unassigned course";
}

export function batchNameOf(payment: PaymentRecord): string {
  // For an event the useful grouping is the event itself
  if (isEventPayment(payment)) return (payment.event?.title || "").trim() || sourceLabel(payment);
  return (payment.enrollment.batchName || "").trim() || "Unassigned batch";
}

/**
 * "Batch A · Exam Prep" (or just the batch when the course is already implied).
 * Batch names repeat across courses, so the course keeps them apart.
 */
export function batchLabelOf(payment: PaymentRecord, withCourse: boolean): string {
  return withCourse ? `${batchNameOf(payment)} · ${courseNameOf(payment)}` : batchNameOf(payment);
}

/**
 * Keep only payments made with one method (case-insensitive, exact).
 * Course and batch are filtered on the server by id, so only the method,
 * which is free text on each payment, is matched here.
 */
export function filterByMethod(payments: PaymentRecord[], method: string): PaymentRecord[] {
  const wanted = method.trim().toLowerCase();
  if (!wanted) return payments;
  return payments.filter((p) => normalizeMethod(p.paymentMethod).toLowerCase() === wanted);
}

/* ------------------------------------------------------------------ */
/* KPIs                                                                */
/* ------------------------------------------------------------------ */

export function computeKpis(payments: PaymentRecord[]): PaymentKpis {
  let collected = 0;
  let successCount = 0;
  let largestPayment = 0;
  let pendingCount = 0;
  let pendingAmount = 0;
  let failedCount = 0;
  let failedAmount = 0;
  let discountTotal = 0;
  let discountCount = 0;

  for (const p of payments) {
    if (p.status === "SUCCESS") {
      collected += p.amount;
      successCount += 1;
      if (p.amount > largestPayment) largestPayment = p.amount;
      if (p.discountAmount && p.discountAmount > 0) {
        discountTotal += p.discountAmount;
        discountCount += 1;
      }
    } else if (p.status === "PENDING") {
      pendingCount += 1;
      pendingAmount += p.amount;
    } else if (p.status === "FAILED") {
      failedCount += 1;
      failedAmount += p.amount;
    }
  }

  return {
    collected,
    successCount,
    averagePayment: successCount > 0 ? collected / successCount : 0,
    largestPayment,
    pendingCount,
    pendingAmount,
    failedCount,
    failedAmount,
    totalCount: payments.length,
    successRate: payments.length > 0 ? (successCount / payments.length) * 100 : null,
    discountTotal,
    discountCount,
  };
}

/* ------------------------------------------------------------------ */
/* Chart series                                                        */
/* ------------------------------------------------------------------ */

const MAX_TREND_POINTS = 800;

/**
 * Successful collections bucketed per day or month across the whole range.
 * Empty buckets are kept (as zero) so the time axis is continuous.
 */
export function buildTrendSeries(
  payments: PaymentRecord[],
  range: DateRange,
  granularity: TrendGranularity
): TrendPoint[] {
  if (!isValidRange(range)) return [];

  const buckets = new Map<string, { amount: number; count: number }>();
  for (const p of payments) {
    if (p.status !== "SUCCESS") continue;
    const paid = new Date(p.paidAt);
    if (Number.isNaN(paid.getTime())) continue;
    const key = granularity === "day" ? toDateKey(paid) : toMonthKey(paid);
    const bucket = buckets.get(key) || { amount: 0, count: 0 };
    bucket.amount += p.amount;
    bucket.count += 1;
    buckets.set(key, bucket);
  }

  const points: TrendPoint[] = [];
  const startDate = parseDateKey(range.from);
  const endDate = parseDateKey(range.to);

  if (granularity === "day") {
    for (
      let cursor = new Date(startDate);
      cursor <= endDate && points.length < MAX_TREND_POINTS;
      cursor = addDays(cursor, 1)
    ) {
      const key = toDateKey(cursor);
      const bucket = buckets.get(key);
      points.push({
        key,
        label: `${cursor.getDate()} ${MONTHS_SHORT[cursor.getMonth()]}`,
        fullLabel: `${WEEKDAYS_SHORT[cursor.getDay()]}, ${cursor.getDate()} ${
          MONTHS_SHORT[cursor.getMonth()]
        } ${cursor.getFullYear()}`,
        amount: bucket?.amount ?? 0,
        count: bucket?.count ?? 0,
      });
    }
    return points;
  }

  const multiYear = startDate.getFullYear() !== endDate.getFullYear();
  for (
    let cursor = new Date(startDate.getFullYear(), startDate.getMonth(), 1);
    cursor <= endDate && points.length < MAX_TREND_POINTS;
    cursor = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1)
  ) {
    const key = toMonthKey(cursor);
    const bucket = buckets.get(key);
    const monthName = MONTHS_SHORT[cursor.getMonth()];
    points.push({
      key,
      label: multiYear ? `${monthName} ${cursor.getFullYear()}` : monthName,
      fullLabel: `${monthName} ${cursor.getFullYear()}`,
      amount: bucket?.amount ?? 0,
      count: bucket?.count ?? 0,
    });
  }
  return points;
}

export interface StatusSegmentData {
  status: PaymentStatus;
  label: string;
  count: number;
  amount: number;
}

export function buildStatusBreakdown(payments: PaymentRecord[]): StatusSegmentData[] {
  const totals: Record<PaymentStatus, { count: number; amount: number }> = {
    SUCCESS: { count: 0, amount: 0 },
    PENDING: { count: 0, amount: 0 },
    FAILED: { count: 0, amount: 0 },
  };
  for (const p of payments) {
    if (totals[p.status]) {
      totals[p.status].count += 1;
      totals[p.status].amount += p.amount;
    }
  }
  return (["SUCCESS", "PENDING", "FAILED"] as PaymentStatus[]).map((status) => ({
    status,
    label: STATUS_LABELS[status],
    count: totals[status].count,
    amount: totals[status].amount,
  }));
}

/**
 * Successful collections grouped by course, batch or payment method, largest first.
 * The tail beyond maxItems is folded into a single "Other" row.
 * Batches are keyed by id (names repeat across courses); pass withCourse to
 * include the course in each batch label.
 */
export function buildBreakdown(
  payments: PaymentRecord[],
  dimension: "course" | "method" | "batch",
  maxItems = 6,
  options: { withCourse?: boolean } = {}
): BreakdownItem[] {
  const groups = new Map<string, BreakdownItem>();
  for (const p of payments) {
    if (p.status !== "SUCCESS") continue;
    let label: string;
    let key: string;
    if (dimension === "course") {
      label = courseNameOf(p);
      key = label.toLowerCase();
    } else if (dimension === "batch") {
      label = batchLabelOf(p, options.withCourse ?? false);
      key = `batch-${p.enrollment.batchId ?? label.toLowerCase()}`;
    } else {
      label = normalizeMethod(p.paymentMethod);
      key = label.toLowerCase();
    }
    const group = groups.get(key) || { key, label, amount: 0, count: 0 };
    group.amount += p.amount;
    group.count += 1;
    groups.set(key, group);
  }

  const sorted = Array.from(groups.values()).sort(
    (a, b) => b.amount - a.amount || a.label.localeCompare(b.label)
  );
  if (sorted.length <= maxItems) return sorted;

  const head = sorted.slice(0, maxItems - 1);
  const tail = sorted.slice(maxItems - 1);
  head.push({
    key: "__other__",
    label: `Other (${tail.length})`,
    amount: tail.reduce((sum, t) => sum + t.amount, 0),
    count: tail.reduce((sum, t) => sum + t.count, 0),
  });
  return head;
}

/** Round an axis maximum up to a clean value and return evenly spaced ticks */
export function niceScale(max: number, targetTicks = 4): { max: number; ticks: number[] } {
  if (!Number.isFinite(max) || max <= 0) return { max: 1, ticks: [0, 1] };
  const rawStep = max / targetTicks;
  const magnitude = 10 ** Math.floor(Math.log10(rawStep));
  const normalized = rawStep / magnitude;
  const niceNormalized =
    normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 2.5 ? 2.5 : normalized <= 5 ? 5 : 10;
  const step = niceNormalized * magnitude;
  const niceMax = Math.ceil(max / step) * step;
  const ticks: number[] = [];
  for (let value = 0; value <= niceMax + step / 2; value += step) {
    ticks.push(Number(value.toFixed(10)));
  }
  return { max: niceMax, ticks };
}

/* ------------------------------------------------------------------ */
/* Table filtering & sorting                                           */
/* ------------------------------------------------------------------ */

export type PaymentSortKey = "date-desc" | "date-asc" | "amount-desc" | "amount-asc";

export function searchPayments(payments: PaymentRecord[], query: string): PaymentRecord[] {
  const q = query.trim().toLowerCase();
  if (!q) return payments;
  return payments.filter((p) => {
    const haystack = [
      p.transactionRef,
      paymentRefLabel(p),
      String(p.paymentId ?? ""),
      p.paymentMethod,
      p.enrollment.studentName,
      p.enrollment.studentEmail,
      p.enrollment.studentCode,
      p.enrollment.courseName,
      p.enrollment.batchName,
      p.event?.title,
      p.event?.venue,
      p.booking?.reference,
      p.booking?.source,
      p.source,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return haystack.includes(q);
  });
}

export function sortPayments(payments: PaymentRecord[], sort: PaymentSortKey): PaymentRecord[] {
  const copy = [...payments];
  switch (sort) {
    case "date-asc":
      return copy.sort((a, b) => new Date(a.paidAt).getTime() - new Date(b.paidAt).getTime());
    case "amount-desc":
      return copy.sort((a, b) => b.amount - a.amount);
    case "amount-asc":
      return copy.sort((a, b) => a.amount - b.amount);
    case "date-desc":
    default:
      return copy.sort((a, b) => new Date(b.paidAt).getTime() - new Date(a.paidAt).getTime());
  }
}
