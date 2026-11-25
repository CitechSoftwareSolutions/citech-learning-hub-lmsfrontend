import React from "react";
import { BatchStatus, AccessStatus, BatchType } from "../../types/batch.types";
import { CourseStatus } from "../../types/course.types";

export interface BadgeProps {
  children: React.ReactNode;
  variant?: "success" | "warning" | "neutral" | "info" | "danger" | "purple";
  size?: "sm" | "md";
  className?: string;
  dot?: boolean;
}

export function Badge({
  children,
  variant = "neutral",
  size = "md",
  className = "",
  dot = false,
}: BadgeProps) {
  const variantStyles = {
    success: "bg-primary/10 text-primary border-primary/20 dark:bg-primary/20 dark:text-primary dark:border-primary/30",
    warning: "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400 border-amber-200 dark:border-amber-900/60",
    neutral: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700",
    info: "bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-400 border-sky-200 dark:border-sky-900/60",
    danger: "bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400 border-rose-200 dark:border-rose-900/60",
    purple: "bg-purple-50 text-purple-700 dark:bg-purple-950/40 dark:text-purple-400 border-purple-200 dark:border-purple-900/60",
  };

  const dotColors = {
    success: "bg-primary",
    warning: "bg-amber-500",
    neutral: "bg-slate-400 dark:bg-slate-500",
    info: "bg-sky-500",
    danger: "bg-rose-500",
    purple: "bg-purple-500",
  };

  const sizeStyles = {
    sm: "text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider",
    md: "text-[11px] px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 border shrink-0 select-none whitespace-nowrap ${sizeStyles[size]} ${variantStyles[variant]} ${className}`}
    >
      {dot && <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotColors[variant]}`} />}
      {children}
    </span>
  );
}

export function BatchStatusBadge({ status }: { status: BatchStatus }) {
  switch (status) {
    case "ACTIVE":
      return (
        <Badge variant="success" dot>
          Active
        </Badge>
      );
    case "INACTIVE":
      return (
        <Badge variant="danger" dot>
          Inactive
        </Badge>
      );
    case "COMPLETED":
      return (
        <Badge variant="info" dot>
          Completed
        </Badge>
      );
    default:
      return <Badge variant="neutral">{status}</Badge>;
  }
}

export function AccessStatusBadge({ status }: { status: AccessStatus }) {
  switch (status) {
    case "OPEN":
      return (
        <Badge variant="success" size="sm" dot>
          Open
        </Badge>
      );
    case "CLOSED":
      return (
        <Badge variant="warning" size="sm" dot>
          Closed
        </Badge>
      );
    default:
      return (
        <Badge variant="neutral" size="sm">
          {status}
        </Badge>
      );
  }
}

export function BatchTypeBadge({ batchType }: { batchType: BatchType | null | undefined }) {
  switch (batchType) {
    case "CORE_THEORY":
      return (
        <Badge variant="purple" size="sm">
          Core Theory
        </Badge>
      );
    case "RAPID_REVISION":
      return (
        <Badge variant="info" size="sm">
          Rapid Revision
        </Badge>
      );
    default:
      return (
        <Badge variant="neutral" size="sm">
          Unclassified
        </Badge>
      );
  }
}

export function CourseStatusBadge({ status }: { status: CourseStatus }) {
  switch (status) {
    case "ACTIVE":
      return (
        <Badge variant="success" dot>
          Active
        </Badge>
      );
    case "INACTIVE":
      return (
        <Badge variant="danger" dot>
          Inactive
        </Badge>
      );
    case "DRAFT":
      return (
        <Badge variant="warning" dot>
          Draft
        </Badge>
      );
    default:
      return <Badge variant="neutral">{status}</Badge>;
  }
}
