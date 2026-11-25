"use client";

import React from "react";
import { AdminSlip, SlipStatusFilter } from "../../types/paymentSlip.types";
import { formatMoney } from "../../utils/paymentAnalytics";
import { useSystemDateFormat } from "../../lib/date-utils";
import { Button } from "../ui/Button";
import { EyeIcon, FileTextIcon } from "../ui/Icons";
import { SlipStatusBadge, slipTargetLabel } from "./SlipStatusBadge";

interface SlipsListProps {
  slips: AdminSlip[];
  isLoading: boolean;
  status: SlipStatusFilter;
  isFiltering: boolean;
  symbol: string;
  onOpen: (slip: AdminSlip) => void;
}

function EmptyState({ status, isFiltering }: { status: SlipStatusFilter; isFiltering: boolean }) {
  const title = isFiltering
    ? "No slips match your filters"
    : status === "PENDING"
    ? "No slips are waiting for approval"
    : "No slips here yet";
  const text = isFiltering
    ? "Try a different search, course, batch or status."
    : status === "PENDING"
    ? "When a student uploads a bank slip it will appear here for you to review."
    : "Slips students upload for their payments will be listed here.";
  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-2xs p-12 text-center">
      <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 mx-auto flex items-center justify-center mb-4">
        <FileTextIcon className="w-6 h-6" />
      </div>
      <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1">{title}</h3>
      <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">{text}</p>
    </div>
  );
}

function LoadingRows() {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-2xs overflow-hidden">
      <div className="p-6 space-y-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="animate-pulse flex items-center justify-between gap-4 py-3 border-b border-slate-100 dark:border-slate-800 last:border-0">
            <div className="w-1/4 space-y-2">
              <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-3/4" />
              <div className="h-3 bg-slate-100 dark:bg-slate-800 rounded w-1/2" />
            </div>
            <div className="w-1/4 h-4 bg-slate-100 dark:bg-slate-800 rounded" />
            <div className="w-1/6 h-4 bg-slate-100 dark:bg-slate-800 rounded" />
            <div className="w-24 h-6 bg-slate-100 dark:bg-slate-800 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function SlipsTable({ slips, isLoading, status, isFiltering, symbol, onOpen }: SlipsListProps) {
  const { formatDateTime } = useSystemDateFormat();

  // Below lg the card list renders its own loading / empty states
  if (isLoading) {
    return (
      <div className="hidden lg:block">
        <LoadingRows />
      </div>
    );
  }
  if (slips.length === 0) {
    return (
      <div className="hidden lg:block">
        <EmptyState status={status} isFiltering={isFiltering} />
      </div>
    );
  }

  return (
    <div className="hidden lg:block bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-2xs overflow-hidden transition-colors">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200/90 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-800/60 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              <th className="py-3 px-4">Uploaded</th>
              <th className="py-3 px-4">Student</th>
              <th className="py-3 px-4">Course &amp; batch</th>
              <th className="py-3 px-4">Paying for</th>
              <th className="py-3 px-4 text-right">Amount</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-xs text-slate-700 dark:text-slate-300">
            {slips.map((slip) => (
              <tr
                key={slip.slipId}
                onClick={() => onOpen(slip)}
                className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
              >
                <td className="py-3.5 px-4 whitespace-nowrap text-slate-600 dark:text-slate-400">{formatDateTime(slip.uploadedAt)}</td>
                <td className="py-3.5 px-4">
                  <div className="font-semibold text-slate-900 dark:text-white">{slip.student.fullName || "—"}</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{slip.student.studentCode || "—"}</div>
                </td>
                <td className="py-3.5 px-4">
                  <div className="font-medium text-slate-800 dark:text-slate-200">{slip.course.courseName || "—"}</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{slip.batch.batchName || "—"}</div>
                </td>
                <td className="py-3.5 px-4 whitespace-nowrap text-slate-700 dark:text-slate-300">{slipTargetLabel(slip)}</td>
                <td className="py-3.5 px-4 text-right whitespace-nowrap font-bold text-slate-900 dark:text-white tabular-nums">
                  {formatMoney(slip.amount, symbol)}
                </td>
                <td className="py-3.5 px-4">
                  <SlipStatusBadge status={slip.status} size="sm" />
                </td>
                <td className="py-3.5 px-4 text-right">
                  <Button
                    variant={slip.status === "PENDING" ? "primary" : "outline"}
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpen(slip);
                    }}
                    leftIcon={<EyeIcon className="w-3.5 h-3.5" />}
                    aria-label={`${slip.status === "PENDING" ? "Review" : "View"} slip from ${slip.student.fullName || "student"}`}
                  >
                    {slip.status === "PENDING" ? "Review" : "View"}
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** Card layout for screens below the lg breakpoint */
export function SlipCardsMobile({ slips, isLoading, status, isFiltering, symbol, onOpen }: SlipsListProps) {
  const { formatDateTime } = useSystemDateFormat();

  if (isLoading) {
    return (
      <div className="lg:hidden space-y-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 p-4 animate-pulse space-y-3">
            <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-1/2" />
            <div className="h-3 bg-slate-100 dark:bg-slate-800 rounded w-3/4" />
          </div>
        ))}
      </div>
    );
  }
  if (slips.length === 0) {
    return (
      <div className="lg:hidden">
        <EmptyState status={status} isFiltering={isFiltering} />
      </div>
    );
  }

  return (
    <div className="lg:hidden space-y-3">
      {slips.map((slip) => (
        <button
          key={slip.slipId}
          type="button"
          onClick={() => onOpen(slip)}
          className="w-full text-left bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-2xs p-4 space-y-2.5 cursor-pointer hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">{slip.student.fullName || "—"}</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">{slip.student.studentCode || "—"}</div>
            </div>
            <SlipStatusBadge status={slip.status} size="sm" />
          </div>
          <div className="text-xs text-slate-600 dark:text-slate-400 line-clamp-1">
            {slip.course.courseName} • {slip.batch.batchName}
          </div>
          <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-100 dark:border-slate-800">
            <span className="text-slate-500 dark:text-slate-400">{formatDateTime(slip.uploadedAt)}</span>
            <span className="font-bold text-slate-900 dark:text-white tabular-nums">{formatMoney(slip.amount, symbol)}</span>
          </div>
        </button>
      ))}
    </div>
  );
}
