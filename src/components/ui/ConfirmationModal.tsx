"use client";

import React from "react";
import { Modal } from "./Modal";
import { Button } from "./Button";
import { AlertCircleIcon, Trash2Icon } from "./Icons";

export interface ConfirmationModalProps {
  isOpen: boolean;
  onClose?: () => void;
  onCancel?: () => void;
  onConfirm: () => void | Promise<void>;
  title?: string;
  message?: string;
  confirmText?: string;
  confirmLabel?: string;
  cancelText?: string;
  cancelLabel?: string;
  variant?: "danger" | "primary" | "warning";
  isLoading?: boolean;
}

export function ConfirmationModal({
  isOpen,
  onClose,
  onCancel,
  onConfirm,
  title = "Are you sure?",
  message = "Please confirm this action to proceed.",
  confirmText,
  confirmLabel,
  cancelText,
  cancelLabel,
  variant = "danger",
  isLoading = false,
}: ConfirmationModalProps) {
  const isDanger = variant === "danger";
  const defaultConfirmText = isDanger ? "Yes, Delete" : "Yes, Save Changes";
  const effectiveConfirmText = confirmLabel || confirmText || defaultConfirmText;
  const effectiveCancelText = cancelLabel || cancelText || "Cancel";

  const handleClose = () => {
    if (onCancel) onCancel();
    else if (onClose) onClose();
  };

  const handleConfirm = async () => {
    await onConfirm();
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title={title} maxWidth="sm">
      <div className="flex flex-col gap-4">
        <div className="flex items-start gap-3">
          <div
            className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
              isDanger
                ? "bg-rose-100 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400"
                : variant === "warning"
                ? "bg-amber-100 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400"
                : "bg-primary/10 dark:bg-primary/20 text-primary dark:text-brand-300"
            }`}
          >
            {isDanger ? (
              <Trash2Icon className="w-5 h-5" />
            ) : (
              <AlertCircleIcon className="w-5 h-5" />
            )}
          </div>
          <div className="flex-1 pt-0.5">
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {message}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleClose}
            disabled={isLoading}
          >
            {effectiveCancelText}
          </Button>
          <Button
            type="button"
            variant={isDanger ? "danger" : "primary"}
            size="sm"
            onClick={handleConfirm}
            isLoading={isLoading}
            disabled={isLoading}
          >
            {effectiveConfirmText}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
