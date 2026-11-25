"use client";

import React, { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import { copyToClipboard } from "@/utils/clipboard";

interface CopyButtonProps {
  /** Text placed on the clipboard, or a function returning it at click time */
  text: string | (() => string);
  label?: string;
  copiedLabel?: string;
  className?: string;
  /** Compact icon-and-label style for use inside cards and lists */
  size?: "sm" | "md";
}

export function CopyButton({
  text,
  label = "Copy",
  copiedLabel = "Copied!",
  className = "",
  size = "md",
}: CopyButtonProps) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  async function handleClick(e: React.MouseEvent) {
    e.stopPropagation();
    const ok = await copyToClipboard(typeof text === "function" ? text() : text);
    setState(ok ? "copied" : "failed");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setState("idle"), 2000);
  }

  const sizing = size === "sm" ? "px-2.5 py-1 text-[11px] gap-1" : "px-3 py-1.5 text-xs gap-1.5";
  const tone =
    state === "copied"
      ? "border-brand-500 bg-brand-50 text-brand-700 dark:bg-brand-950/40 dark:text-brand-300"
      : state === "failed"
      ? "border-rose-300 bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300"
      : "border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-brand-500 hover:text-brand-700 dark:hover:text-brand-300";

  return (
    <button
      type="button"
      onClick={handleClick}
      className={`inline-flex items-center justify-center font-semibold rounded-lg border transition-colors cursor-pointer ${sizing} ${tone} ${className}`}
      aria-live="polite"
    >
      {state === "copied" ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
      {state === "copied" ? copiedLabel : state === "failed" ? "Copy failed" : label}
    </button>
  );
}
