"use client";

import React from "react";
import { Modal } from "./Modal";
import { Button } from "./Button";
import { BulkItemOutcome } from "../../utils/bulkRun";

interface BulkResultModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  /** Past-tense verb for the success line, e.g. "deleted" or "updated". */
  verb: string;
  outcomes: BulkItemOutcome[];
}

/**
 * Per-item outcome of a bulk action.
 *
 * A bulk delete is expected to partially succeed — the API rejects any course
 * or batch that still has dependent records — so the failures are listed with
 * the reason the server gave rather than collapsed into one generic error.
 */
export function BulkResultModal({
  isOpen,
  onClose,
  title,
  verb,
  outcomes,
}: BulkResultModalProps) {
  const succeeded = outcomes.filter((o) => o.ok);
  const failed = outcomes.filter((o) => !o.ok);

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} maxWidth="md">
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <div className="flex-1 p-3 rounded-xl bg-brand-50 border border-brand-200 text-center">
            <span className="block text-lg font-black text-brand-700">
              {succeeded.length}
            </span>
            <span className="text-[11px] font-semibold text-brand-800 uppercase tracking-wide">
              {verb}
            </span>
          </div>
          <div className="flex-1 p-3 rounded-xl bg-rose-50 border border-rose-200 text-center">
            <span className="block text-lg font-black text-rose-700">
              {failed.length}
            </span>
            <span className="text-[11px] font-semibold text-rose-800 uppercase tracking-wide">
              Skipped
            </span>
          </div>
        </div>

        {failed.length > 0 && (
          <div className="flex flex-col gap-2">
            <span className="text-xs font-bold text-slate-900">
              These could not be {verb} and were left unchanged:
            </span>
            <div className="max-h-64 overflow-y-auto flex flex-col gap-2 pr-1">
              {failed.map((item) => (
                <div
                  key={item.id}
                  className="p-2.5 rounded-lg bg-rose-50/70 border border-rose-200"
                >
                  <span className="block text-xs font-bold text-rose-900">
                    {item.label}
                  </span>
                  <span className="block text-[11px] text-rose-700 mt-0.5 leading-relaxed">
                    {item.error}
                  </span>

                  {item.blockers && item.blockers.length > 0 && (
                    <div className="mt-2 pt-2 border-t border-rose-200/70">
                      <span className="block text-[10px] font-bold text-rose-800 uppercase tracking-wide mb-1.5">
                        {item.blockersLabel || "Blocking records"}
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {item.blockers.map((blocker, idx) => (
                          <span
                            key={idx}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-rose-200 text-[11px] font-semibold text-rose-900"
                          >
                            {blocker.label}
                            {blocker.meta && (
                              <span className="text-[10px] font-medium text-rose-500">
                                {blocker.meta}
                              </span>
                            )}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {failed.length === 0 && (
          <p className="text-xs text-slate-600 m-0">
            All selected items were {verb} successfully.
          </p>
        )}

        <div className="flex justify-end pt-2 border-t border-slate-100">
          <Button type="button" variant="primary" onClick={onClose}>
            Done
          </Button>
        </div>
      </div>
    </Modal>
  );
}
