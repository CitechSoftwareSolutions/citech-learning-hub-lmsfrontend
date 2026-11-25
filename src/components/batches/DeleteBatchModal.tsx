import React, { useState } from "react";
import { Batch } from "../../types/batch.types";
import { Modal } from "../ui/Modal";
import { Button } from "../ui/Button";
import { AlertCircleIcon, Trash2Icon } from "../ui/Icons";
import { ApiError } from "../../services/api";

interface DeleteBatchModalProps {
  isOpen: boolean;
  onClose: () => void;
  batch: Batch | null;
  onDelete: (batchId: number) => Promise<void>;
}

export function DeleteBatchModal({
  isOpen,
  onClose,
  batch,
  onDelete,
}: DeleteBatchModalProps) {
  const [error, setError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  if (!batch) return null;

  async function handleDelete() {
    setIsDeleting(true);
    setError(null);
    try {
      await onDelete(batch!.batchId);
      onClose();
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        if (err.statusCode === 401) {
          setError("Authentication is required to delete batch data.");
        } else if (err.statusCode === 409) {
          setError("This batch cannot be deleted because related academic records still exist.");
        } else {
          setError(err.message);
        }
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Failed to delete batch. Please try again.");
      }
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Delete Batch"
      maxWidth="md"
    >
      <div className="flex flex-col gap-4">
        <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 text-amber-900 dark:text-amber-200 rounded-lg text-xs flex items-start gap-2.5">
          <AlertCircleIcon className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold block">Academic Safety Notice</span>
            <span className="text-[11px] text-amber-800 dark:text-amber-300 block mt-0.5 leading-relaxed">
              Deleting a batch removes all scheduled dates and configurations. Batches with active student enrollments or uploaded materials cannot be deleted.
            </span>
          </div>
        </div>

        <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
          Are you sure you want to delete{" "}
          <strong className="text-slate-900 dark:text-white font-semibold">&ldquo;{batch.batchName}&rdquo;</strong>?
        </p>

        {error && (
          <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-rose-800 dark:text-rose-300 rounded-lg text-xs flex items-start gap-2">
            <AlertCircleIcon className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800 mt-2">
          <Button variant="outline" onClick={onClose} disabled={isDeleting}>
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={handleDelete}
            isLoading={isDeleting}
            leftIcon={<Trash2Icon className="w-4 h-4" />}
          >
            Delete Batch
          </Button>
        </div>
      </div>
    </Modal>
  );
}
