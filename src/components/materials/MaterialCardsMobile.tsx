import React from "react";
import { Material, formatWeekLabel, formatAudience } from "../../types/material.types";
import { Badge } from "../ui/Badge";
import { getMaterialDownloadUrl } from "../../services/material.service";
import {
  CategoryBadge,
  TypeBadge,
  getMaterialTypeIcon,
  getEffectiveVisibility,
  formatFileSize,
} from "./materialDisplay";
import {
  DownloadIcon,
  ExternalLinkIcon,
  EyeIcon,
  Trash2Icon,
  BookOpenIcon,
  LayersIcon,
  CalendarIcon,
} from "../ui/Icons";

interface MaterialCardsMobileProps {
  materials: Material[];
  isLoading: boolean;
  onViewDetails: (material: Material) => void;
  onDeleteClick: (material: Material) => void;
  onToggleVisibility?: (material: Material) => void;
  onToggleDownload?: (material: Material) => void;
}

export function MaterialCardsMobile({
  materials,
  isLoading,
  onViewDetails,
  onDeleteClick,
  onToggleVisibility,
  onToggleDownload,
}: MaterialCardsMobileProps) {
  if (isLoading) {
    return (
      <div className="lg:hidden space-y-3">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="animate-pulse bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-2xs space-y-3"
          >
            <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-3/4"></div>
            <div className="h-3 bg-slate-100 dark:bg-slate-800 rounded w-1/2"></div>
            <div className="flex gap-2">
              <div className="h-5 w-14 bg-slate-100 dark:bg-slate-800 rounded"></div>
              <div className="h-5 w-14 bg-slate-100 dark:bg-slate-800 rounded"></div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (materials.length === 0) {
    return null; // Empty state handled by table component
  }

  return (
    <div className="lg:hidden space-y-3">
      {materials.map((mat) => {
        const isLink = mat.materialType === "LINK";
        const downloadUrl = isLink
          ? mat.fileUrl
          : getMaterialDownloadUrl(mat.materialId);
        const TypeIcon = getMaterialTypeIcon(mat.materialType);
        const { isExpired, isVisible } = getEffectiveVisibility(mat);
        const fileSize = formatFileSize(mat.fileSizeBytes);

        return (
          <div
            key={mat.materialId}
            className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-2xs space-y-3 transition-colors"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-2.5 min-w-0">
                <div className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 shrink-0 mt-0.5">
                  <TypeIcon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <button
                    type="button"
                    onClick={() => onViewDetails(mat)}
                    className="text-sm font-semibold text-slate-900 dark:text-white hover:text-primary dark:hover:text-primary text-left line-clamp-1 cursor-pointer"
                  >
                    {mat.title}
                  </button>
                  <div className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
                    {new Date(mat.uploadedAt).toLocaleDateString()}
                    {fileSize ? ` · ${fileSize}` : ""}
                  </div>
                </div>
              </div>
              <div className="flex flex-col items-end gap-1 shrink-0">
                <CategoryBadge category={mat.category} />
                <TypeBadge type={mat.materialType} />
              </div>
            </div>

            <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1 pt-1 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-200 font-medium">
                <BookOpenIcon className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                <span>{mat.module?.moduleName || `Module #${mat.moduleId}`}</span>
              </div>
              <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                <LayersIcon className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                <span>{mat.batch?.batchName || `Batch #${mat.batchId}`}</span>
              </div>
              <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                <CalendarIcon className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                <span>{formatWeekLabel(mat.weekNumber)}</span>
                <span>· {formatAudience(mat.audienceTeams)}</span>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800 gap-2">
              <div className="flex items-center gap-1.5 flex-wrap">
                {isExpired ? (
                  <Badge variant="warning" size="sm">
                    Expired (Hidden)
                  </Badge>
                ) : (
                  <button
                    type="button"
                    onClick={() => onToggleVisibility?.(mat)}
                    className="cursor-pointer transition-transform active:scale-95 text-left"
                    title="Click to toggle visibility"
                  >
                    <Badge
                      variant={isVisible ? "success" : "neutral"}
                      size="sm"
                      dot={isVisible}
                    >
                      {isVisible ? "Visible" : "Hidden"}
                    </Badge>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => onToggleDownload?.(mat)}
                  className="cursor-pointer transition-transform active:scale-95 text-left"
                  title="Click to toggle student download access"
                >
                  <Badge variant={mat.allowDownload ? "info" : "danger"} size="sm">
                    {mat.allowDownload ? "Downloadable" : "No download"}
                  </Badge>
                </button>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <a
                  href={downloadUrl}
                  target={isLink ? "_blank" : undefined}
                  rel="noreferrer"
                  className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-primary dark:hover:text-primary hover:bg-primary/10 dark:hover:bg-slate-800 transition-colors"
                  title={isLink ? "Open Link" : "Download"}
                >
                  {isLink ? (
                    <ExternalLinkIcon className="w-4 h-4" />
                  ) : (
                    <DownloadIcon className="w-4 h-4" />
                  )}
                </a>
                <button
                  type="button"
                  onClick={() => onViewDetails(mat)}
                  className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  title="Details"
                >
                  <EyeIcon className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteClick(mat)}
                  className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-rose-700 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                  title="Delete"
                >
                  <Trash2Icon className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
