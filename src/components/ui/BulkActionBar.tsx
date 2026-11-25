"use client";

import React from "react";
import { Trash2 } from "lucide-react";

export interface BulkStatusOption {
  value: string;
  label: string;
}

interface BulkActionBarProps {
  selectedCount: number;
  /** Singular noun, e.g. "course". */
  noun: string;
  /** Plural form. Defaults to noun + "s"; pass it for words like "batches". */
  nounPlural?: string;
  onClearSelection: () => void;
  onDeleteClick: () => void;
  /** Omitted entirely when the entity has no status update endpoint. */
  statusOptions?: BulkStatusOption[];
  onStatusChange?: (status: string) => void;
  isBusy?: boolean;
}

/**
 * Selection summary + bulk actions, shown only while at least one row is
 * selected. Mirrors the bar already used on the Students page so the three
 * admin tables read the same way.
 */
export function BulkActionBar({
  selectedCount,
  noun,
  nounPlural,
  onClearSelection,
  onDeleteClick,
  statusOptions,
  onStatusChange,
  isBusy = false,
}: BulkActionBarProps) {
  if (selectedCount === 0) return null;

  const showStatus = Boolean(statusOptions?.length && onStatusChange);

  return (
    <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md rounded-2xl px-4 py-3 shadow-2xs border border-slate-200/90 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-slate-800 dark:text-slate-100 animate-in fade-in slide-in-from-top-2 duration-200">
      <div className="flex items-center gap-3">
        <span className="w-6 h-6 rounded-lg bg-primary/10 text-primary font-black text-xs flex items-center justify-center border border-primary/20">
          {selectedCount}
        </span>
        <span className="text-xs font-bold text-slate-900 dark:text-white">
          {selectedCount === 1
            ? `1 ${noun} selected`
            : `${selectedCount} ${nounPlural || `${noun}s`} selected`}
        </span>
        <button
          type="button"
          onClick={onClearSelection}
          className="text-xs text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white font-semibold px-2 py-0.5 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          Deselect All
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {showStatus && (
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Set Status:
            </span>
            <div className="inline-flex p-1 bg-slate-100/90 dark:bg-slate-800 rounded-xl gap-0.5 border border-slate-200/60 dark:border-slate-700">
              {statusOptions!.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  disabled={isBusy}
                  onClick={() => onStatusChange!(option.value)}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-bold text-slate-600 dark:text-slate-300 hover:text-primary hover:bg-white dark:hover:bg-slate-700 hover:shadow-2xs transition-all cursor-pointer disabled:opacity-50"
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <button
          type="button"
          disabled={isBusy}
          onClick={onDeleteClick}
          className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Delete ({selectedCount})</span>
        </button>
      </div>
    </div>
  );
}
