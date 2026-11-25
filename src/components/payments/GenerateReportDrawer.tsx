"use client";

import React, { useMemo, useState } from "react";
import { DateRange, PaymentRecord } from "../../types/payment.types";
import { parseDateKey } from "../../utils/paymentAnalytics";
import {
  REPORT_TYPES,
  ReportType,
  buildReport,
  downloadTextFile,
  formatReportCell,
  openPrintableReport,
  reportFilename,
  reportToCsv,
  reportToPrintHtml,
} from "../../utils/paymentReports";
import { useSystemDateFormat } from "../../lib/date-utils";
import { Drawer } from "../ui/Drawer";
import { Button } from "../ui/Button";
import { DownloadIcon, FileTextIcon } from "../ui/Icons";

interface GenerateReportDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  /** Payments already scoped by the page filters (date range, course, method) */
  payments: PaymentRecord[];
  range: DateRange;
  /** Display names of the active filters ("" = all) */
  course: string;
  batch: string;
  method: string;
  symbol: string;
  onNotify: (type: "success" | "error", title: string, message: string) => void;
}

const PREVIEW_ROWS = 8;

export function GenerateReportDrawer({
  isOpen,
  onClose,
  payments,
  range,
  course,
  batch,
  method,
  symbol,
  onNotify,
}: GenerateReportDrawerProps) {
  const { formatDate, formatDateTime } = useSystemDateFormat();
  const [reportType, setReportType] = useState<ReportType>("ledger");

  const report = useMemo(() => buildReport(reportType, payments, symbol), [reportType, payments, symbol]);

  const periodLabel = `${formatDate(parseDateKey(range.from))} – ${formatDate(parseDateKey(range.to))}`;
  const filterLines = [
    `Period: ${periodLabel}`,
    `Course: ${course || "All courses"}`,
    `Batch: ${batch || "All batches"}`,
    `Payment method: ${method || "All methods"}`,
    `Payment records in scope: ${payments.length.toLocaleString("en-US")}`,
    `Amounts in ${symbol}`,
  ];

  const hasData = report.rows.length > 0;
  const previewRows = report.rows.slice(0, PREVIEW_ROWS);
  const hiddenRows = report.rows.length - previewRows.length;

  const handleCsv = () => {
    downloadTextFile(reportFilename(report.type, range.from, range.to), reportToCsv(report));
    onNotify(
      "success",
      "Report downloaded",
      `${report.title}: ${report.rows.length.toLocaleString("en-US")} row${report.rows.length === 1 ? "" : "s"} saved as CSV.`
    );
  };

  const handlePrint = () => {
    const html = reportToPrintHtml(report, {
      appName: process.env.NEXT_PUBLIC_APP_NAME || "CITECH LMS",
      generatedAt: formatDateTime(new Date()),
      filterLines,
    });
    if (!openPrintableReport(html)) {
      onNotify("error", "Pop-up blocked", "Allow pop-ups for this site, then try printing the report again.");
    }
  };

  return (
    <Drawer
      isOpen={isOpen}
      onClose={onClose}
      title="Generate report"
      subtitle="Reports use the date range, course, batch and payment method selected on the page."
      width="xl"
      footer={
        <>
          <Button
            variant="outline"
            onClick={handlePrint}
            disabled={!hasData}
            leftIcon={<FileTextIcon className="w-4 h-4" />}
          >
            Print / Save as PDF
          </Button>
          <Button
            variant="primary"
            onClick={handleCsv}
            disabled={!hasData}
            leftIcon={<DownloadIcon className="w-4 h-4" />}
          >
            Download CSV
          </Button>
        </>
      }
    >
      <fieldset className="space-y-2">
        <legend className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
          Report type
        </legend>
        <div role="radiogroup" aria-label="Report type" className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {REPORT_TYPES.map((type) => {
            const isSelected = type.id === reportType;
            return (
              <button
                key={type.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => setReportType(type.id)}
                className={`text-left rounded-xl border p-3.5 transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40 ${
                  isSelected
                    ? "border-brand-600 bg-brand-50 dark:bg-brand-950/40 dark:border-brand-500"
                    : "border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/60"
                }`}
              >
                <span className="block text-xs font-bold text-slate-900 dark:text-white">{type.title}</span>
                <span className="block text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-snug">{type.description}</span>
              </button>
            );
          })}
        </div>
      </fieldset>

      <div className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/50 p-4">
        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">Report scope</div>
        <ul className="text-xs text-slate-700 dark:text-slate-300 space-y-1">
          {filterLines.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </div>

      <div className="space-y-2.5">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">Preview: {report.title}</h3>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            {report.rows.length.toLocaleString("en-US")} row{report.rows.length === 1 ? "" : "s"}
          </span>
        </div>

        {hasData ? (
          <div className="overflow-x-auto rounded-lg border border-slate-200/80 dark:border-slate-800">
            <table className="w-full text-left text-xs whitespace-nowrap">
              <thead className="bg-slate-50 dark:bg-slate-800 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <tr>
                  {report.columns.map((col) => (
                    <th key={col.key} className={`py-2 px-3 ${col.kind === "text" ? "" : "text-right"}`}>
                      {col.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                {previewRows.map((row, i) => (
                  <tr key={i}>
                    {report.columns.map((col) => (
                      <td
                        key={col.key}
                        className={`py-1.5 px-3 ${col.kind === "text" ? "" : "text-right tabular-nums"}`}
                      >
                        {formatReportCell(row[col.key], col.kind)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
              {report.totals && (
                <tfoot className="bg-slate-50 dark:bg-slate-800 font-bold text-slate-900 dark:text-white">
                  <tr>
                    {report.columns.map((col) => (
                      <td
                        key={col.key}
                        className={`py-2 px-3 ${col.kind === "text" ? "" : "text-right tabular-nums"}`}
                      >
                        {formatReportCell(report.totals?.[col.key], col.kind)}
                      </td>
                    ))}
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        ) : (
          <div className="rounded-lg border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center text-xs text-slate-500 dark:text-slate-400">
            There are no payments to report on for this scope. Widen the date range or clear the course,
            batch and method filters.
          </div>
        )}

        {hiddenRows > 0 && (
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Showing the first {PREVIEW_ROWS} rows. All {report.rows.length.toLocaleString("en-US")} rows are
            included in the download and print.
          </p>
        )}

        {report.notes.length > 0 && (
          <ul className="list-disc pl-4 text-[11px] text-slate-500 dark:text-slate-400 space-y-0.5">
            {report.notes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        )}
      </div>
    </Drawer>
  );
}
