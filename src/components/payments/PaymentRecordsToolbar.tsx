import React from "react";
import { PaymentStatusFilter } from "../../types/payment.types";
import { PaymentSortKey } from "../../utils/paymentAnalytics";
import { Input } from "../ui/Input";
import { Select } from "../ui/Select";
import { Button } from "../ui/Button";
import { DownloadIcon, SearchIcon, XIcon } from "../ui/Icons";

interface PaymentRecordsToolbarProps {
  statusFilter: PaymentStatusFilter;
  counts: Record<PaymentStatusFilter, number>;
  onStatusChange: (status: PaymentStatusFilter) => void;
  search: string;
  onSearchChange: (value: string) => void;
  sort: PaymentSortKey;
  onSortChange: (sort: PaymentSortKey) => void;
  onExport: () => void;
  canExport: boolean;
}

const STATUS_TABS: {
  value: PaymentStatusFilter;
  label: string;
  active: string;
  inactive: string;
}[] = [
  {
    value: "ALL",
    label: "All payments",
    active: "bg-brand-700 hover:bg-brand-800 text-white shadow-xs border border-brand-800/20",
    inactive: "bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white",
  },
  {
    value: "SUCCESS",
    label: "Successful",
    active: "bg-green-700 hover:bg-green-800 text-white shadow-xs border border-green-800/20",
    inactive: "bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 hover:bg-green-50 dark:hover:bg-green-950/40 hover:text-green-700 dark:hover:text-green-300",
  },
  {
    value: "PENDING",
    label: "Pending",
    active: "bg-amber-700 hover:bg-amber-800 text-white shadow-xs border border-amber-800/20",
    inactive: "bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 hover:bg-amber-50 dark:hover:bg-amber-950/40 hover:text-amber-700 dark:hover:text-amber-300",
  },
  {
    value: "FAILED",
    label: "Failed",
    active: "bg-rose-700 hover:bg-rose-800 text-white shadow-xs border border-rose-800/20",
    inactive: "bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-700 dark:hover:text-rose-300",
  },
];

export function PaymentRecordsToolbar({
  statusFilter,
  counts,
  onStatusChange,
  search,
  onSearchChange,
  sort,
  onSortChange,
  onExport,
  canExport,
}: PaymentRecordsToolbarProps) {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-2xs p-4 flex flex-col gap-3.5">
      <div
        role="group"
        aria-label="Payment status"
        className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-slate-100 dark:border-slate-800"
      >
        {STATUS_TABS.map((tab) => {
          const isSelected = statusFilter === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onStatusChange(tab.value)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                isSelected ? tab.active : tab.inactive
              }`}
            >
              {tab.label}
              <span
                className={`px-1.5 rounded-full text-[10px] tabular-nums ${
                  isSelected ? "bg-white/20 text-white" : "bg-slate-200/70 dark:bg-slate-700 text-slate-600 dark:text-slate-300"
                }`}
              >
                {counts[tab.value].toLocaleString("en-US")}
              </span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-center">
        <div className="lg:col-span-6">
          <Input
            placeholder="Search by student, code, email, transaction ref or course..."
            aria-label="Search payments"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            leftIcon={<SearchIcon className="w-4 h-4 text-slate-400" />}
            rightIcon={
              search ? (
                <button
                  type="button"
                  onClick={() => onSearchChange("")}
                  className="hover:text-slate-600 dark:hover:text-slate-300 focus:outline-none cursor-pointer"
                  aria-label="Clear search"
                >
                  <XIcon className="w-3.5 h-3.5" />
                </button>
              ) : undefined
            }
          />
        </div>

        <div className="lg:col-span-3">
          <Select
            aria-label="Sort payments"
            value={sort}
            onChange={(e) => onSortChange(e.target.value as PaymentSortKey)}
            options={[
              { value: "date-desc", label: "Newest first" },
              { value: "date-asc", label: "Oldest first" },
              { value: "amount-desc", label: "Amount: high to low" },
              { value: "amount-asc", label: "Amount: low to high" },
            ]}
          />
        </div>

        <div className="lg:col-span-3 flex lg:justify-end">
          <Button
            variant="outline"
            onClick={onExport}
            disabled={!canExport}
            leftIcon={<DownloadIcon className="w-4 h-4" />}
          >
            Export these rows
          </Button>
        </div>
      </div>
    </div>
  );
}
