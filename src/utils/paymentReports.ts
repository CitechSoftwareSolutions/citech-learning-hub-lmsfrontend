/**
 * Financial report builders and exporters (CSV download, printable HTML).
 * Reports are computed client-side from the already-loaded payment dataset.
 */
import { PaymentRecord } from "../types/payment.types";
import {
  STATUS_LABELS,
  batchNameOf,
  courseNameOf,
  normalizeMethod,
  paymentRefLabel,
  toDateKey,
  toMonthKey,
} from "./paymentAnalytics";

export type ReportType = "ledger" | "daily" | "monthly" | "by-course" | "by-batch" | "by-method" | "exceptions";

export const REPORT_TYPES: { id: ReportType; title: string; description: string }[] = [
  {
    id: "ledger",
    title: "Transaction ledger",
    description: "Every payment in the period with student, course, method and status.",
  },
  {
    id: "daily",
    title: "Daily collection summary",
    description: "Payments, collections, pending and failed totals for each active day.",
  },
  {
    id: "monthly",
    title: "Monthly collection summary",
    description: "The same summary rolled up by calendar month.",
  },
  {
    id: "by-course",
    title: "Revenue by course",
    description: "Collected revenue, average payment, discounts and share per course.",
  },
  {
    id: "by-batch",
    title: "Revenue by batch",
    description: "Collected revenue, average payment, discounts and share for each batch.",
  },
  {
    id: "by-method",
    title: "Revenue by payment method",
    description: "Collected revenue and share for each payment method.",
  },
  {
    id: "exceptions",
    title: "Pending & failed payments",
    description: "Payments that did not complete, for follow-up with students.",
  },
];

export type ColumnKind = "text" | "money" | "int" | "percent";
export type ReportCell = string | number | null;

export interface ReportColumn {
  key: string;
  label: string;
  kind: ColumnKind;
}

export interface BuiltReport {
  type: ReportType;
  title: string;
  columns: ReportColumn[];
  rows: Record<string, ReportCell>[];
  /** Summary row shown beneath the data, or null when a total is not meaningful */
  totals: Record<string, ReportCell> | null;
  notes: string[];
}

const pad2 = (n: number) => String(n).padStart(2, "0");

/** Local YYYY-MM-DD HH:mm */
function toLocalDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `${toDateKey(d)} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

/* ------------------------------------------------------------------ */
/* Builders                                                            */
/* ------------------------------------------------------------------ */

function ledgerColumns(symbol: string): ReportColumn[] {
  return [
    { key: "paymentId", label: "Payment ID", kind: "text" },
    { key: "paidAt", label: "Date & time", kind: "text" },
    { key: "student", label: "Student", kind: "text" },
    { key: "studentCode", label: "Student code", kind: "text" },
    { key: "email", label: "Email", kind: "text" },
    { key: "course", label: "Course", kind: "text" },
    { key: "batch", label: "Batch", kind: "text" },
    { key: "method", label: "Method", kind: "text" },
    { key: "reference", label: "Transaction ref", kind: "text" },
    { key: "status", label: "Status", kind: "text" },
    { key: "amount", label: `Amount (${symbol})`, kind: "money" },
    { key: "discount", label: `Discount (${symbol})`, kind: "money" },
  ];
}

function ledgerRow(p: PaymentRecord): Record<string, ReportCell> {
  return {
    paymentId: paymentRefLabel(p),
    paidAt: toLocalDateTime(p.paidAt),
    student: p.enrollment.studentName || "—",
    studentCode: p.enrollment.studentCode || "—",
    email: p.enrollment.studentEmail || "—",
    course: courseNameOf(p),
    batch: batchNameOf(p),
    method: normalizeMethod(p.paymentMethod),
    reference: p.transactionRef,
    status: STATUS_LABELS[p.status] ?? p.status,
    amount: round2(p.amount),
    discount: p.discountAmount ? round2(p.discountAmount) : null,
  };
}

function newestFirst(payments: PaymentRecord[]): PaymentRecord[] {
  return [...payments].sort((a, b) => new Date(b.paidAt).getTime() - new Date(a.paidAt).getTime());
}

interface PeriodAccumulator {
  total: number;
  successCount: number;
  collected: number;
  pendingCount: number;
  pendingAmount: number;
  failedCount: number;
  failedAmount: number;
  discounts: number;
}

function emptyAccumulator(): PeriodAccumulator {
  return {
    total: 0,
    successCount: 0,
    collected: 0,
    pendingCount: 0,
    pendingAmount: 0,
    failedCount: 0,
    failedAmount: 0,
    discounts: 0,
  };
}

function accumulate(acc: PeriodAccumulator, p: PaymentRecord) {
  acc.total += 1;
  if (p.status === "SUCCESS") {
    acc.successCount += 1;
    acc.collected += p.amount;
    acc.discounts += p.discountAmount && p.discountAmount > 0 ? p.discountAmount : 0;
  } else if (p.status === "PENDING") {
    acc.pendingCount += 1;
    acc.pendingAmount += p.amount;
  } else if (p.status === "FAILED") {
    acc.failedCount += 1;
    acc.failedAmount += p.amount;
  }
}

function periodReport(
  type: "daily" | "monthly",
  payments: PaymentRecord[],
  symbol: string
): BuiltReport {
  const groups = new Map<string, PeriodAccumulator>();
  for (const p of payments) {
    const paid = new Date(p.paidAt);
    if (Number.isNaN(paid.getTime())) continue;
    const key = type === "daily" ? toDateKey(paid) : toMonthKey(paid);
    const acc = groups.get(key) || emptyAccumulator();
    accumulate(acc, p);
    groups.set(key, acc);
  }

  const periodLabel = type === "daily" ? "Date" : "Month";
  const columns: ReportColumn[] = [
    { key: "period", label: periodLabel, kind: "text" },
    { key: "total", label: "Payments", kind: "int" },
    { key: "successCount", label: "Successful", kind: "int" },
    { key: "collected", label: `Collected (${symbol})`, kind: "money" },
    { key: "pendingCount", label: "Pending", kind: "int" },
    { key: "pendingAmount", label: `Pending (${symbol})`, kind: "money" },
    { key: "failedCount", label: "Failed", kind: "int" },
    { key: "failedAmount", label: `Failed (${symbol})`, kind: "money" },
    { key: "discounts", label: `Discounts (${symbol})`, kind: "money" },
  ];

  const grand = emptyAccumulator();
  const rows = Array.from(groups.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, acc]) => {
      grand.total += acc.total;
      grand.successCount += acc.successCount;
      grand.collected += acc.collected;
      grand.pendingCount += acc.pendingCount;
      grand.pendingAmount += acc.pendingAmount;
      grand.failedCount += acc.failedCount;
      grand.failedAmount += acc.failedAmount;
      grand.discounts += acc.discounts;
      return {
        period: key,
        total: acc.total,
        successCount: acc.successCount,
        collected: round2(acc.collected),
        pendingCount: acc.pendingCount,
        pendingAmount: round2(acc.pendingAmount),
        failedCount: acc.failedCount,
        failedAmount: round2(acc.failedAmount),
        discounts: round2(acc.discounts),
      };
    });

  return {
    type,
    title: type === "daily" ? "Daily collection summary" : "Monthly collection summary",
    columns,
    rows,
    totals: {
      period: "Total",
      total: grand.total,
      successCount: grand.successCount,
      collected: round2(grand.collected),
      pendingCount: grand.pendingCount,
      pendingAmount: round2(grand.pendingAmount),
      failedCount: grand.failedCount,
      failedAmount: round2(grand.failedAmount),
      discounts: round2(grand.discounts),
    },
    notes: [
      type === "daily"
        ? "Only days with at least one payment record are listed."
        : "Only months with at least one payment record are listed.",
      "Collected and discount figures cover successful payments only.",
    ],
  };
}

function dimensionReport(
  type: "by-course" | "by-batch" | "by-method",
  payments: PaymentRecord[],
  symbol: string
): BuiltReport {
  interface Group {
    label: string;
    /** Only used by the batch report */
    course: string;
    count: number;
    collected: number;
    discounts: number;
  }
  const groups = new Map<string, Group>();
  let grandCollected = 0;

  for (const p of payments) {
    if (p.status !== "SUCCESS") continue;
    const label =
      type === "by-course" ? courseNameOf(p) : type === "by-batch" ? batchNameOf(p) : normalizeMethod(p.paymentMethod);
    // Batch names repeat across courses, so batches are keyed by id
    const key = type === "by-batch" ? `batch-${p.enrollment.batchId ?? label.toLowerCase()}` : label.toLowerCase();
    const group = groups.get(key) || { label, course: courseNameOf(p), count: 0, collected: 0, discounts: 0 };
    group.count += 1;
    group.collected += p.amount;
    group.discounts += p.discountAmount && p.discountAmount > 0 ? p.discountAmount : 0;
    groups.set(key, group);
    grandCollected += p.amount;
  }

  const sorted = Array.from(groups.values()).sort(
    (a, b) => b.collected - a.collected || a.label.localeCompare(b.label)
  );

  const columns: ReportColumn[] = [
    {
      key: "label",
      label: type === "by-course" ? "Course" : type === "by-batch" ? "Batch" : "Payment method",
      kind: "text",
    },
    ...(type === "by-batch" ? [{ key: "course", label: "Course", kind: "text" } as ReportColumn] : []),
    { key: "count", label: "Successful payments", kind: "int" },
    { key: "collected", label: `Collected (${symbol})`, kind: "money" },
    { key: "average", label: `Average payment (${symbol})`, kind: "money" },
    { key: "discounts", label: `Discounts (${symbol})`, kind: "money" },
    { key: "share", label: "Share of collected", kind: "percent" },
  ];

  const rows = sorted.map((g) => ({
    label: g.label,
    course: g.course,
    count: g.count,
    collected: round2(g.collected),
    average: g.count > 0 ? round2(g.collected / g.count) : 0,
    discounts: round2(g.discounts),
    share: grandCollected > 0 ? Math.round((g.collected / grandCollected) * 1000) / 10 : 0,
  }));

  const totalCount = sorted.reduce((sum, g) => sum + g.count, 0);
  const totalDiscounts = sorted.reduce((sum, g) => sum + g.discounts, 0);

  return {
    type,
    title:
      type === "by-course"
        ? "Revenue by course"
        : type === "by-batch"
        ? "Revenue by batch"
        : "Revenue by payment method",
    columns,
    rows,
    totals: {
      label: "Total",
      course: null,
      count: totalCount,
      collected: round2(grandCollected),
      average: totalCount > 0 ? round2(grandCollected / totalCount) : 0,
      discounts: round2(totalDiscounts),
      share: grandCollected > 0 ? 100 : 0,
    },
    notes: ["Only successful payments are counted."],
  };
}

export function buildReport(
  type: ReportType,
  payments: PaymentRecord[],
  symbol: string
): BuiltReport {
  switch (type) {
    case "ledger": {
      const rows = newestFirst(payments).map(ledgerRow);
      const collected = payments
        .filter((p) => p.status === "SUCCESS")
        .reduce((sum, p) => sum + p.amount, 0);
      const discounts = payments
        .filter((p) => p.status === "SUCCESS")
        .reduce((sum, p) => sum + (p.discountAmount && p.discountAmount > 0 ? p.discountAmount : 0), 0);
      return {
        type,
        title: "Transaction ledger",
        columns: ledgerColumns(symbol),
        rows,
        totals: {
          paymentId: "Total collected",
          amount: round2(collected),
          discount: round2(discounts),
        },
        notes: [
          "The total counts successful payments only; pending and failed payments are listed but not counted.",
        ],
      };
    }
    case "daily":
    case "monthly":
      return periodReport(type, payments, symbol);
    case "by-course":
    case "by-batch":
    case "by-method":
      return dimensionReport(type, payments, symbol);
    case "exceptions": {
      const listed = newestFirst(payments.filter((p) => p.status !== "SUCCESS"));
      const outstanding = listed.reduce((sum, p) => sum + p.amount, 0);
      return {
        type,
        title: "Pending & failed payments",
        columns: ledgerColumns(symbol),
        rows: listed.map(ledgerRow),
        totals: {
          paymentId: `Total (${listed.length} records)`,
          amount: round2(outstanding),
        },
        notes: ["These amounts have not been collected."],
      };
    }
  }
}

/* ------------------------------------------------------------------ */
/* Cell formatting                                                     */
/* ------------------------------------------------------------------ */

/** Human-readable cell for on-screen preview and print */
export function formatReportCell(value: ReportCell | undefined, kind: ColumnKind): string {
  if (value === null || value === undefined || value === "") return "";
  if (typeof value === "string") return value;
  switch (kind) {
    case "money":
      return value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    case "percent":
      return `${value.toFixed(1)}%`;
    case "int":
      return value.toLocaleString("en-US");
    default:
      return String(value);
  }
}

/* ------------------------------------------------------------------ */
/* CSV                                                                 */
/* ------------------------------------------------------------------ */

function csvCell(value: ReportCell | undefined, kind: ColumnKind): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "number") {
    if (kind === "money") return value.toFixed(2);
    if (kind === "percent") return value.toFixed(1);
    return String(value);
  }
  let text = value;
  // Neutralise spreadsheet formula injection from user-controlled text
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  if (/[",\r\n]/.test(text)) text = `"${text.replace(/"/g, '""')}"`;
  return text;
}

export function reportToCsv(report: BuiltReport): string {
  const header = report.columns.map((c) => csvCell(c.label, "text")).join(",");
  const lines = [header];
  for (const row of report.rows) {
    lines.push(report.columns.map((c) => csvCell(row[c.key], c.kind)).join(","));
  }
  if (report.totals) {
    const totals = report.totals;
    lines.push(report.columns.map((c) => csvCell(totals[c.key], c.kind)).join(","));
  }
  return lines.join("\r\n");
}

/** Save text as a file. UTF-8 BOM keeps accented names intact in Excel. */
export function downloadTextFile(filename: string, content: string, mime = "text/csv"): void {
  const blob = new Blob(["﻿", content], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function reportFilename(type: ReportType, from: string, to: string): string {
  return `citech-payments-${type}-${from}_to_${to}.csv`;
}

/* ------------------------------------------------------------------ */
/* Printable report                                                    */
/* ------------------------------------------------------------------ */

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export interface PrintMeta {
  appName: string;
  generatedAt: string;
  filterLines: string[];
}

export function reportToPrintHtml(report: BuiltReport, meta: PrintMeta): string {
  const head = report.columns
    .map((c) => {
      const align = c.kind === "text" ? "left" : "right";
      return `<th style="text-align:${align}">${escapeHtml(c.label)}</th>`;
    })
    .join("");

  const renderRow = (row: Record<string, ReportCell>, isTotal = false) =>
    `<tr${isTotal ? ' class="total"' : ""}>${report.columns
      .map((c) => {
        const align = c.kind === "text" ? "left" : "right";
        return `<td style="text-align:${align}">${escapeHtml(formatReportCell(row[c.key], c.kind))}</td>`;
      })
      .join("")}</tr>`;

  const body = report.rows.map((r) => renderRow(r)).join("");
  const totals = report.totals ? renderRow(report.totals, true) : "";
  const notes = report.notes.map((n) => `<li>${escapeHtml(n)}</li>`).join("");
  const filters = meta.filterLines.map((l) => `<div>${escapeHtml(l)}</div>`).join("");

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(report.title)} — ${escapeHtml(meta.appName)}</title>
<style>
  * { box-sizing: border-box; }
  body { font-family: Inter, system-ui, -apple-system, "Segoe UI", sans-serif; color: #0f172a; margin: 32px; font-size: 12px; }
  h1 { font-size: 20px; margin: 0 0 4px; }
  .app { font-size: 11px; font-weight: 700; letter-spacing: .06em; text-transform: uppercase; color: #475569; margin-bottom: 6px; }
  .meta { color: #475569; margin: 8px 0 18px; line-height: 1.6; }
  table { width: 100%; border-collapse: collapse; }
  th { font-size: 10px; text-transform: uppercase; letter-spacing: .04em; color: #475569; border-bottom: 1.5px solid #cbd5e1; padding: 7px 8px; }
  td { padding: 6px 8px; border-bottom: 1px solid #e2e8f0; vertical-align: top; }
  tr.total td { font-weight: 700; border-top: 1.5px solid #94a3b8; border-bottom: none; background: #f8fafc; }
  ul { color: #475569; padding-left: 18px; margin-top: 16px; }
  .empty { padding: 24px; text-align: center; color: #64748b; }
  @media print { body { margin: 12mm; } thead { display: table-header-group; } tr { break-inside: avoid; } }
</style>
</head>
<body>
  <div class="app">${escapeHtml(meta.appName)}</div>
  <h1>${escapeHtml(report.title)}</h1>
  <div class="meta">${filters}<div>Generated ${escapeHtml(meta.generatedAt)}</div></div>
  <table>
    <thead><tr>${head}</tr></thead>
    <tbody>${body || `<tr><td class="empty" colspan="${report.columns.length}">No records in this period.</td></tr>`}${totals}</tbody>
  </table>
  ${notes ? `<ul>${notes}</ul>` : ""}
  <script>window.addEventListener("load", function () { setTimeout(function () { window.print(); }, 300); });</script>
</body>
</html>`;
}

/**
 * Open the report in a new tab and trigger the browser print dialog
 * (where "Save as PDF" is available). Returns false if the popup was blocked.
 * A separate document is used because the app stylesheet deliberately hides
 * the page when printing.
 */
export function openPrintableReport(html: string): boolean {
  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const win = window.open(url, "_blank");
  if (!win) {
    URL.revokeObjectURL(url);
    return false;
  }
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return true;
}
