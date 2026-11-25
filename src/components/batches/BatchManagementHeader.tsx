import React from "react";
import { Button } from "../ui/Button";
import { PlusIcon, LayersIcon } from "../ui/Icons";

interface BatchManagementHeaderProps {
  onCreateClick: () => void;
  totalBatches?: number | null;
}

export function BatchManagementHeader({
  onCreateClick,
  totalBatches,
}: BatchManagementHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200/80 dark:border-slate-800">
      <div>
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-primary text-on-primary rounded-xl shadow-xs">
            <LayersIcon className="w-5 h-5" />
          </div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
            Batch Management
          </h1>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-2xl leading-relaxed">
          Create, monitor, and assign students to academic batches for your programs.
        </p>

        {typeof totalBatches === "number" && (
          <div className="flex items-center gap-2 mt-3 flex-wrap">
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
              Total: {totalBatches}
            </span>
          </div>
        )}
      </div>

      <div className="flex items-center gap-2.5 self-start sm:self-auto shrink-0">
        <Button
          variant="primary"
          onClick={onCreateClick}
          leftIcon={<PlusIcon className="w-4 h-4" />}
          className="shadow-xs cursor-pointer"
        >
          Create Batch
        </Button>
      </div>
    </div>
  );
}

