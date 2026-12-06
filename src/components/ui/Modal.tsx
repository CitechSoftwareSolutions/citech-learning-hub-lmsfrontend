import React, { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { XIcon } from "./Icons";

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidth?: "sm" | "md" | "lg" | "xl";
}

/**
 * Open modals, innermost last. A modal can open another (e.g. "Edit offer" inside
 * "Edit course"): Escape closes only the top one, and the page stays locked until
 * the last one closes.
 */
const openModals: symbol[] = [];

export function Modal({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = "md",
}: ModalProps) {
  // The latest onClose, so the effect below runs only when the modal opens or closes:
  // re-running it on every render would move this modal back to the top of the stack
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    if (!isOpen) return;
    const id = Symbol("modal");
    openModals.push(id);
    document.body.style.overflow = "hidden";
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && openModals[openModals.length - 1] === id) {
        onCloseRef.current();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      const index = openModals.indexOf(id);
      if (index !== -1) openModals.splice(index, 1);
      if (openModals.length === 0) document.body.style.overflow = "unset";
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const maxWidthStyles = {
    sm: "max-w-sm",
    md: "max-w-md",
    lg: "max-w-lg",
    xl: "max-w-xl",
  };

  const dialog = (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-hidden">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-900/60 dark:bg-black/70 backdrop-blur-xs transition-opacity duration-200"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Dialog box */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-headline"
        className={`relative w-full ${maxWidthStyles[maxWidth]} max-h-[calc(100vh-1.5rem)] sm:max-h-[calc(100vh-3rem)] bg-white dark:bg-slate-900 rounded-2xl sm:rounded-xl shadow-2xl border border-slate-200/80 dark:border-slate-800 flex flex-col overflow-hidden transform transition-all duration-200 z-10 text-slate-900 dark:text-slate-100`}
      >
        {/* Header */}
        <div className="shrink-0 flex items-start justify-between px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div>
            <h3 id="modal-headline" className="text-sm sm:text-base font-bold text-slate-900 dark:text-white tracking-tight leading-snug">
              {title}
            </h3>
            {subtitle && <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg p-1 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0 ml-2 cursor-pointer"
          >
            <XIcon className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 sm:py-5">{children}</div>
      </div>
    </div>
  );

  // Rendered at the end of <body> so a modal opened inside a drawer or another modal is not
  // clipped by (or positioned against) its parent's transform
  return typeof document === "undefined" ? dialog : createPortal(dialog, document.body);
}
