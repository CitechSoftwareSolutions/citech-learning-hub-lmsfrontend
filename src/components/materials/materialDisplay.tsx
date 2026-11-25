import React from "react";
import {
  Material,
  MaterialCategory,
  MaterialType,
  MATERIAL_CATEGORY_LABELS,
  MATERIAL_TYPE_LABELS,
} from "../../types/material.types";
import { Badge, BadgeProps } from "../ui/Badge";
import {
  FileTextIcon,
  ExternalLinkIcon,
  ImageIcon,
  ListIcon,
  BookOpenIcon,
} from "../ui/Icons";

type BadgeVariant = NonNullable<BadgeProps["variant"]>;

const CATEGORY_VARIANTS: Record<MaterialCategory, BadgeVariant> = {
  SHORT_NOTE: "warning",
  SUMMARY: "success",
  LECTURE_MATERIAL: "info",
  GUIDELINE: "purple",
  OTHER: "neutral",
};

const TYPE_VARIANTS: Record<MaterialType, BadgeVariant> = {
  PDF: "danger",
  DOCUMENT: "info",
  IMAGE: "purple",
  LINK: "neutral",
  TEXT: "success",
};

const TYPE_ICONS: Record<MaterialType, React.ComponentType<{ className?: string }>> = {
  PDF: FileTextIcon,
  DOCUMENT: FileTextIcon,
  IMAGE: ImageIcon,
  LINK: ExternalLinkIcon,
  TEXT: ListIcon,
};

/** Icon for a delivery format, falling back safely for unknown values. */
export function getMaterialTypeIcon(
  type: MaterialType
): React.ComponentType<{ className?: string }> {
  return TYPE_ICONS[type] || FileTextIcon;
}

/** Icon for a category. All categories share one glyph today. */
export function getMaterialCategoryIcon(): React.ComponentType<{ className?: string }> {
  return BookOpenIcon;
}

/**
 * Accent colours per category pill, keyed to the badge palette.
 *
 * Shared by the administrator's filter bar and the student's, so a student
 * recognises a category by the same colour an administrator filed it under.
 */
export const CATEGORY_PILL_STYLES: Record<
  MaterialCategory,
  { active: string; inactive: string }
> = {
  SHORT_NOTE: {
    active: "bg-amber-600 dark:bg-amber-600 text-white shadow-xs border border-amber-600 font-semibold",
    inactive:
      "bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 hover:bg-amber-50 dark:hover:bg-amber-950/40 hover:text-amber-700 dark:hover:text-amber-300",
  },
  SUMMARY: {
    active: "bg-primary text-on-primary shadow-xs border border-primary font-semibold",
    inactive:
      "bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 hover:bg-primary/10 dark:hover:bg-primary/20 hover:text-primary dark:hover:text-brand-300",
  },
  LECTURE_MATERIAL: {
    active: "bg-sky-600 dark:bg-sky-600 text-white shadow-xs border border-sky-600 font-semibold",
    inactive:
      "bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 hover:bg-sky-50 dark:hover:bg-sky-950/40 hover:text-sky-700 dark:hover:text-sky-300",
  },
  GUIDELINE: {
    active: "bg-purple-600 dark:bg-purple-600 text-white shadow-xs border border-purple-600 font-semibold",
    inactive:
      "bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 hover:bg-purple-50 dark:hover:bg-purple-950/40 hover:text-purple-700 dark:hover:text-purple-300",
  },
  OTHER: {
    active: "bg-slate-700 dark:bg-slate-600 text-white shadow-xs border border-slate-700 font-semibold",
    inactive:
      "bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white",
  },
};

export const ALL_PILL_STYLE = {
  active: "bg-primary text-on-primary shadow-xs border border-primary font-semibold",
  inactive:
    "bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white",
};

export function CategoryBadge({
  category,
  size = "sm",
}: {
  category: MaterialCategory;
  size?: "sm" | "md";
}) {
  return (
    <Badge variant={CATEGORY_VARIANTS[category] || "neutral"} size={size}>
      {MATERIAL_CATEGORY_LABELS[category] || category}
    </Badge>
  );
}

export function TypeBadge({
  type,
  size = "sm",
}: {
  type: MaterialType;
  size?: "sm" | "md";
}) {
  return (
    <Badge variant={TYPE_VARIANTS[type] || "neutral"} size={size}>
      {MATERIAL_TYPE_LABELS[type] || type}
    </Badge>
  );
}

/**
 * A material is only reachable by students when it is active, visible, and its
 * study deadline (if any) has not passed. The same rule runs server-side.
 */
export function getEffectiveVisibility(material: Material): {
  isExpired: boolean;
  isVisible: boolean;
} {
  const isExpired = material.deadlineAt
    ? new Date(material.deadlineAt) < new Date()
    : false;
  const isVisible =
    material.visibility === "VISIBLE" && material.status === "ACTIVE" && !isExpired;

  return { isExpired, isVisible };
}

/** Human-readable file size, or null when the size is unknown. */
export function formatFileSize(bytes?: number | null): string | null {
  if (bytes === undefined || bytes === null || bytes <= 0) return null;
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
