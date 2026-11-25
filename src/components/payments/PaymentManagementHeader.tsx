import React from "react";
import Link from "next/link";
import { Button } from "../ui/Button";
import { CreditCardIcon, FileTextIcon, RefreshCwIcon, ShieldCheckIcon } from "../ui/Icons";

interface PaymentManagementHeaderProps {
  onGenerateReport: () => void;
  onRefresh: () => void;
  isRefreshing: boolean;
  canGenerateReport: boolean;
  /** Bank slips waiting for approval; null while unknown or unavailable */
  pendingSlips?: number | null;
}

export function PaymentManagementHeader({
  onGenerateReport,
  onRefresh,
  isRefreshing,
  canGenerateReport,
  pendingSlips = null,
}: PaymentManagementHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200/80 dark:border-slate-800">
      <div>
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-brand-600 text-white rounded-xl shadow-xs">
            <CreditCardIcon className="w-5 h-5" />
          </div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">Payments</h1>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-2xl leading-relaxed">
          Track every student payment, monitor collections and outstanding dues, and generate financial reports.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto shrink-0">
        <Link
          href="/admin/payment-slips"
          className="inline-flex items-center gap-2 h-9.5 px-3.5 rounded-lg text-sm font-semibold border border-slate-200/90 dark:border-slate-700 bg-slate-50/90 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white shadow-2xs transition-all focus:outline-none focus:ring-2 focus:ring-brand-600/30"
        >
          <ShieldCheckIcon className="w-4 h-4" />
          <span>Bank slips</span>
          {pendingSlips !== null && pendingSlips > 0 && (
            <span
              className="min-w-5 px-1.5 py-0.5 rounded-full bg-amber-500 text-white text-[11px] font-bold leading-none text-center tabular-nums"
              title={`${pendingSlips} awaiting approval`}
            >
              {pendingSlips > 99 ? "99+" : pendingSlips}
            </span>
          )}
        </Link>
        <Button
          variant="outline"
          onClick={onRefresh}
          disabled={isRefreshing}
          leftIcon={<RefreshCwIcon className={`w-4 h-4 ${isRefreshing ? "animate-spin" : ""}`} />}
        >
          Refresh
        </Button>
        <Button
          variant="primary"
          onClick={onGenerateReport}
          disabled={!canGenerateReport}
          leftIcon={<FileTextIcon className="w-4 h-4" />}
        >
          Generate report
        </Button>
      </div>
    </div>
  );
}
