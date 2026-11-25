import React from "react";
import { Material, formatWeekLabel, formatAudience } from "../../types/material.types";
import { Badge } from "../ui/Badge";
import { Button } from "../ui/Button";
import { getMaterialDownloadUrl } from "../../services/material.service";
import {
  CategoryBadge,
  TypeBadge,
  getMaterialTypeIcon,
  getEffectiveVisibility,
  formatFileSize,
} from "./materialDisplay";
import {
  FileTextIcon,
  DownloadIcon,
  ExternalLinkIcon,
  EyeIcon,
  Trash2Icon,
  CalendarIcon,
  BookOpenIcon,
  LayersIcon,
  LockIcon,
} from "../ui/Icons";

interface MaterialTableProps {
  materials: Material[];
  isLoading: boolean;
  onViewDetails: (material: Material) => void;
  onDeleteClick: (material: Material) => void;
  onToggleVisibility?: (material: Material) => void;
  onToggleDownload?: (material: Material) => void;
  onCreateClick: () => void;
  isFiltering: boolean;
}

export function MaterialTable({
  materials,
  isLoading,
  onViewDetails,
  onDeleteClick,
  onToggleVisibility,
  onToggleDownload,
  onCreateClick,
  isFiltering,
}: MaterialTableProps) {
  if (isLoading) {
    return (
      <div className="hidden lg:block bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-2xs overflow-hidden">
        <div className="p-6 space-y-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="animate-pulse flex items-center justify-between gap-4 py-3 border-b border-slate-100 dark:border-slate-800 last:border-0"
            >
              <div className="w-1/3 space-y-2">
                <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-3/4"></div>
                <div className="h-3 bg-slate-100 dark:bg-slate-800 rounded w-1/2"></div>
              </div>
              <div className="w-1/6 h-4 bg-slate-100 dark:bg-slate-800 rounded"></div>
              <div className="w-1/6 h-4 bg-slate-100 dark:bg-slate-800 rounded"></div>
              <div className="w-16 h-6 bg-slate-100 dark:bg-slate-800 rounded-full"></div>
              <div className="w-24 h-8 bg-slate-100 dark:bg-slate-800 rounded-lg"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (materials.length === 0) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-2xs p-12 text-center transition-colors">
        <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 mx-auto flex items-center justify-center mb-4">
          <FileTextIcon className="w-6 h-6" />
        </div>
        <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1">
          {isFiltering ? "No materials match your filters" : "No materials available yet"}
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto mb-5">
          {isFiltering
            ? "Try broadening your search criteria or resetting active filters to view all materials."
            : "Upload short notes, summaries, guide PDFs, images, or type a point-wise summary for your students."}
        </p>
        <Button
          variant="primary"
          size="sm"
          onClick={onCreateClick}
          className="cursor-pointer"
        >
          Add First Material
        </Button>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-2xs overflow-hidden transition-colors">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200/90 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-800/60 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              <th className="py-3 px-4">Material Details</th>
              <th className="py-3 px-4">Module &amp; Batch</th>
              <th className="py-3 px-4">Week</th>
              <th className="py-3 px-4">Category / Type</th>
              <th className="py-3 px-4">Access</th>
              <th className="py-3 px-4">Uploaded</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-xs text-slate-700 dark:text-slate-300">
            {materials.map((mat) => {
              const isLink = mat.materialType === "LINK";
              const downloadUrl = isLink
                ? mat.fileUrl
                : getMaterialDownloadUrl(mat.materialId);
              const TypeIcon = getMaterialTypeIcon(mat.materialType);
              const { isExpired, isVisible } = getEffectiveVisibility(mat);
              const fileSize = formatFileSize(mat.fileSizeBytes);

              return (
                <tr
                  key={mat.materialId}
                  className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors group"
                >
                  {/* Title & Metadata */}
                  <td className="py-3.5 px-4">
                    <div className="flex items-start gap-3">
                      <div className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 shrink-0 mt-0.5 group-hover:bg-primary/10 dark:group-hover:bg-primary/20 group-hover:text-primary dark:group-hover:text-brand-300 transition-colors">
                        <TypeIcon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() => onViewDetails(mat)}
                          className="font-semibold text-slate-900 dark:text-white hover:text-primary dark:hover:text-primary transition-colors line-clamp-1 text-left cursor-pointer"
                          title={mat.title}
                        >
                          {mat.title}
                        </button>
                        <div className="flex items-center gap-2 mt-1 text-[11px] text-slate-400 dark:text-slate-500 flex-wrap">
                          {mat.version && (
                            <span className="font-mono bg-slate-100 dark:bg-slate-800 px-1 rounded text-slate-600 dark:text-slate-300 text-[10px]">
                              v{mat.version}
                            </span>
                          )}
                          {fileSize && (
                            <span className="text-slate-500 text-[10px]">{fileSize}</span>
                          )}
                          {mat.deadlineAt && (
                            <span className="flex items-center gap-1 text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 px-1 rounded text-[10px]">
                              <CalendarIcon className="w-3 h-3" />
                              Deadline: {new Date(mat.deadlineAt).toLocaleDateString()}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </td>

                  {/* Module & Batch */}
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <div className="flex flex-col gap-0.5">
                      <span className="font-medium text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                        <BookOpenIcon className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                        {mat.module?.moduleName || `Module #${mat.moduleId}`}
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                        <LayersIcon className="w-3 h-3 text-slate-400 dark:text-slate-500" />
                        {mat.batch?.batchName || `Batch #${mat.batchId}`}
                      </span>
                      <span
                        className={`inline-flex self-start items-center px-1.5 py-0.5 rounded text-[10px] font-semibold border ${
                          (mat.audienceTeams?.length ?? 0) === 0
                            ? "bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700"
                            : "bg-primary/10 text-primary border-primary/20"
                        }`}
                        title="Who can see it"
                      >
                        {formatAudience(mat.audienceTeams)}
                      </span>
                    </div>
                  </td>

                  {/* Course week */}
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    {mat.weekNumber ? (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700">
                        {formatWeekLabel(mat.weekNumber)}
                      </span>
                    ) : (
                      <span className="text-[11px] text-slate-400 dark:text-slate-500">
                        {formatWeekLabel(null)}
                      </span>
                    )}
                  </td>

                  {/* Category / Type */}
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <div className="flex flex-col items-start gap-1">
                      <CategoryBadge category={mat.category} />
                      <div className="flex items-center gap-1.5">
                        <TypeBadge type={mat.materialType} />
                        {mat.pageCount && mat.pageCount > 0 ? (
                          <span className="text-[11px] text-slate-500 dark:text-slate-400">
                            {mat.pageCount} pages
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </td>

                  {/* Access: visibility + download permission */}
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <div className="flex flex-col items-start gap-1">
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
                        <Badge
                          variant={mat.allowDownload ? "info" : "danger"}
                          size="sm"
                        >
                          {mat.allowDownload ? "Downloadable" : "No download"}
                        </Badge>
                      </button>
                    </div>
                  </td>

                  {/* Uploaded */}
                  <td className="py-3.5 px-4 whitespace-nowrap text-slate-500 dark:text-slate-400">
                    <div>{new Date(mat.uploadedAt).toLocaleDateString()}</div>
                    <div className="text-[10px] text-slate-400 dark:text-slate-500">
                      by {mat.uploader?.fullName || `User #${mat.uploadedBy}`}
                    </div>
                  </td>

                  {/* Actions */}
                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                    <div className="flex items-center justify-end gap-1.5">
                      {/* Download / Open Link */}
                      <a
                        href={downloadUrl}
                        target={isLink ? "_blank" : undefined}
                        rel="noreferrer"
                        className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-primary dark:hover:text-primary hover:bg-primary/10 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                        title={isLink ? "Open Link" : "Download File"}
                      >
                        {isLink ? (
                          <ExternalLinkIcon className="w-4 h-4" />
                        ) : (
                          <DownloadIcon className="w-4 h-4" />
                        )}
                      </a>

                      {!mat.allowDownload && (
                        <span
                          className="p-1.5 text-rose-400"
                          title="Students cannot download this material"
                        >
                          <LockIcon className="w-4 h-4" />
                        </span>
                      )}

                      {/* View details */}
                      <button
                        type="button"
                        onClick={() => onViewDetails(mat)}
                        className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                        title="View details"
                      >
                        <EyeIcon className="w-4 h-4" />
                      </button>

                      {/* Delete */}
                      <button
                        type="button"
                        onClick={() => onDeleteClick(mat)}
                        className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-rose-700 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                        title="Delete material"
                      >
                        <Trash2Icon className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
