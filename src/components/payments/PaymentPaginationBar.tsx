import React from "react";
import { Button } from "../ui/Button";

interface PaymentPaginationBarProps {
  page: number;
  limit: number;
  total: number;
  onPageChange: (page: number) => void;
  onLimitChange: (limit: number) => void;
  /** What is being counted, e.g. "payments" or "slips" */
  noun?: string;
}

export function PaymentPaginationBar({
  page,
  limit,
  total,
  onPageChange,
  onLimitChange,
  noun = "payments",
}: PaymentPaginationBarProps) {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const startItem = total === 0 ? 0 : (page - 1) * limit + 1;
  const endItem = Math.min(page * limit, total);

  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-2xs px-4 py-3 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-400">
      <span>
        Showing <strong className="text-slate-900 dark:text-white">{startItem}</strong> to{" "}
        <strong className="text-slate-900 dark:text-white">{endItem}</strong> of{" "}
        <strong className="text-slate-900 dark:text-white">{total.toLocaleString("en-US")}</strong> {noun}
      </span>

      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1.5">
          <label htmlFor="payments-per-page" className="text-slate-500 dark:text-slate-400 whitespace-nowrap">
            Per page:
          </label>
          <select
            id="payments-per-page"
            value={limit}
            onChange={(e) => onLimitChange(Number(e.target.value))}
            className="border border-slate-200 dark:border-slate-700 rounded-md px-2 py-1 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-medium focus:outline-none focus:ring-1 focus:ring-brand-500 cursor-pointer"
          >
            <option value="10">10</option>
            <option value="20">20</option>
            <option value="50">50</option>
            <option value="100">100</option>
          </select>
        </div>

        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(page - 1)}
            disabled={page <= 1}
            className="px-2.5 py-1 text-xs"
          >
            Previous
          </Button>
          <span className="px-2.5 py-1 text-xs font-semibold text-slate-700 dark:text-slate-300">
            Page {page} of {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(page + 1)}
            disabled={page >= totalPages}
            className="px-2.5 py-1 text-xs"
          >
            Next
          </Button>
        </div>
      </div>
    </div>
  );
}
