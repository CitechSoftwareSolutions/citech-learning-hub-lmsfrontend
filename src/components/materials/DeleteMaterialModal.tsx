import React, { useState } from "react";
import {
  Material,
  MATERIAL_CATEGORY_LABELS,
  MATERIAL_TYPE_LABELS,
} from "../../types/material.types";
import { Modal } from "../ui/Modal";
import { Button } from "../ui/Button";
import { AlertCircleIcon, Trash2Icon } from "../ui/Icons";

interface DeleteMaterialModalProps {
  isOpen: boolean;
  onClose: () => void;
  material: Material | null;
  onDelete: (materialId: number) => Promise<void>;
}

export function DeleteMaterialModal({
  isOpen,
  onClose,
  material,
  onDelete,
}: DeleteMaterialModalProps) {
  const [error, setError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  if (!material) return null;

  async function handleDelete() {
    setIsDeleting(true);
    setError(null);
    try {
      await onDelete(material!.materialId);
      onClose();
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Failed to delete material. Please try again.");
      }
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Delete Lecture Material"
      maxWidth="md"
    >
      <div className="space-y-4">
        {error && (
          <div className="p-3 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 rounded-lg flex items-start gap-2 text-xs text-rose-800 dark:text-rose-300">
            <AlertCircleIcon className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 rounded-xl space-y-1.5">
          <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">
            {material.title}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            {MATERIAL_CATEGORY_LABELS[material.category] || material.category} ·{" "}
            <span className="font-semibold text-slate-700 dark:text-slate-200">
              {MATERIAL_TYPE_LABELS[material.materialType] || material.materialType}
            </span>{" "}
            | Module:{" "}
            <span className="font-semibold text-slate-700 dark:text-slate-200">
              {material.module?.moduleName || `#${material.moduleId}`}
            </span>
          </div>
        </div>

        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          Are you sure you want to delete this material? If this material has an associated file stored in Cloudflare R2, it will be permanently deleted and will no longer be accessible to students.
        </p>

        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isDeleting}
            className="cursor-pointer"
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="danger"
            onClick={handleDelete}
            disabled={isDeleting}
            leftIcon={<Trash2Icon className="w-4 h-4" />}
            className="cursor-pointer"
          >
            {isDeleting ? "Deleting..." : "Permanently Delete"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
