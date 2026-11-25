import React from "react";
import { Material, MATERIAL_TYPE_LABELS, formatWeekLabel, formatAudience, StudentTeam } from "../../types/material.types";
import { MaterialAudiencePicker } from "./MaterialAudiencePicker";
import { getCourseById } from "../../services/course.service";
import { getCourseTeams } from "../../utils/course";
import { Drawer } from "../ui/Drawer";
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
  DownloadIcon,
  ExternalLinkIcon,
  Trash2Icon,
  BookOpenIcon,
  LayersIcon,
  CalendarIcon,
  UsersIcon,
  LockIcon,
} from "../ui/Icons";

interface MaterialDetailDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  material: Material | null;
  onDeleteClick: (material: Material) => void;
  onToggleVisibility?: (material: Material) => void;
  onToggleDownload?: (material: Material) => void;
  /** Save a new audience ([] = everyone) */
  onUpdateAudience?: (material: Material, teams: StudentTeam[]) => Promise<void>;
}

export function MaterialDetailDrawer({
  isOpen,
  onClose,
  material,
  onDeleteClick,
  onToggleVisibility,
  onToggleDownload,
  onUpdateAudience,
}: MaterialDetailDrawerProps) {
  // Editing who can see the material
  const [audienceDraft, setAudienceDraft] = React.useState<StudentTeam[] | null>(null);
  const [audienceTeamsOffered, setAudienceTeamsOffered] = React.useState<StudentTeam[]>([]);
  const [audienceSaving, setAudienceSaving] = React.useState(false);
  const [audienceError, setAudienceError] = React.useState<string | null>(null);
  const [editingMaterialId, setEditingMaterialId] = React.useState<number | null>(null);

  // Leaving one material's drawer drops an unsaved audience edit
  if (material && editingMaterialId !== null && editingMaterialId !== material.materialId) {
    setEditingMaterialId(null);
    setAudienceDraft(null);
    setAudienceError(null);
  }

  async function startAudienceEdit() {
    if (!material) return;
    setAudienceError(null);
    const courseId = material.batch?.courseId ?? material.module?.courseId;
    try {
      const course = courseId ? await getCourseById(Number(courseId)) : null;
      setAudienceTeamsOffered(getCourseTeams(course));
    } catch {
      setAudienceTeamsOffered(getCourseTeams(null));
    }
    setEditingMaterialId(material.materialId);
    setAudienceDraft(material.audienceTeams ?? []);
  }

  async function saveAudience() {
    if (!material || !audienceDraft || !onUpdateAudience) return;
    setAudienceSaving(true);
    setAudienceError(null);
    try {
      await onUpdateAudience(material, audienceDraft);
      setAudienceDraft(null);
      setEditingMaterialId(null);
    } catch (err) {
      setAudienceError(err instanceof Error ? err.message : "Could not update who can see it.");
    } finally {
      setAudienceSaving(false);
    }
  }
  if (!material) return null;

  const isLink = material.materialType === "LINK";
  const downloadUrl = isLink
    ? material.fileUrl
    : getMaterialDownloadUrl(material.materialId);
  const TypeIcon = getMaterialTypeIcon(material.materialType);
  const { isExpired, isVisible } = getEffectiveVisibility(material);
  const fileSize = formatFileSize(material.fileSizeBytes);

  return (
    <Drawer
      isOpen={isOpen}
      onClose={onClose}
      title="Material Details"
      subtitle={`Viewing properties for Material #${material.materialId}`}
      width="lg"
      footer={
        <div className="flex items-center justify-between gap-3 w-full">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              onClose();
              onDeleteClick(material);
            }}
            leftIcon={<Trash2Icon className="w-4 h-4 text-rose-600" />}
            className="text-rose-700 hover:bg-rose-50 border-rose-200 cursor-pointer"
          >
            Delete Material
          </Button>

          <a
            href={downloadUrl}
            target={isLink ? "_blank" : undefined}
            rel="noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-primary hover:opacity-90 text-on-primary shadow-xs transition-colors cursor-pointer"
          >
            {isLink ? (
              <>
                <ExternalLinkIcon className="w-4 h-4" />
                <span>Open External Link</span>
              </>
            ) : (
              <>
                <DownloadIcon className="w-4 h-4" />
                <span>Download File</span>
              </>
            )}
          </a>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Header Block */}
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/90 dark:border-slate-800 flex items-start gap-3">
          <div className="p-3 rounded-xl bg-white dark:bg-slate-800 shadow-2xs border border-slate-200 dark:border-slate-700 text-primary dark:text-brand-400 shrink-0">
            <TypeIcon className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <h3 className="text-base font-bold text-slate-900 dark:text-white leading-snug">
              {material.title}
            </h3>
            {material.description && (
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                {material.description}
              </p>
            )}
            <div className="flex items-center gap-2 mt-2 flex-wrap">
              <CategoryBadge category={material.category} size="md" />
              <TypeBadge type={material.materialType} size="md" />

              {isExpired ? (
                <Badge variant="warning">Expired (Automatically Hidden)</Badge>
              ) : (
                <button
                  type="button"
                  onClick={() => onToggleVisibility?.(material)}
                  className="cursor-pointer transition-transform active:scale-95 text-left"
                  title="Click to toggle visibility"
                >
                  <Badge variant={isVisible ? "success" : "neutral"} dot={isVisible}>
                    {isVisible ? "Visible to Students" : "Hidden from Students"}
                  </Badge>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Student download permission */}
        <div>
          <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider mb-3">
            Student Access
          </h4>
          <button
            type="button"
            onClick={() => onToggleDownload?.(material)}
            aria-pressed={material.allowDownload}
            className={`w-full flex items-center justify-between p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
              material.allowDownload
                ? "bg-primary/10 border-primary/30 ring-1 ring-primary/20 dark:bg-primary/20 dark:border-primary/40"
                : "bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700"
            }`}
          >
            <div className="flex items-center gap-3">
              <div
                className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                  material.allowDownload
                    ? "bg-primary text-on-primary shadow-2xs"
                    : "bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400"
                }`}
              >
                {material.allowDownload ? (
                  <DownloadIcon className="w-5 h-5" />
                ) : (
                  <LockIcon className="w-5 h-5" />
                )}
              </div>
              <div>
                <span className="text-xs font-bold text-slate-900 dark:text-white block leading-snug">
                  {material.allowDownload ? "Downloads Allowed" : "Downloads Blocked"}
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                  {material.allowDownload
                    ? "Students can save their own copy"
                    : "Students can see this material listed but cannot download it"}
                </span>
              </div>
            </div>

            <div
              className={`w-11 h-6 rounded-full p-0.5 transition-colors duration-200 shrink-0 ${
                material.allowDownload ? "bg-primary" : "bg-slate-300 dark:bg-slate-700"
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-white shadow-xs transform transition-transform duration-200 ${
                  material.allowDownload ? "translate-x-5" : "translate-x-0"
                }`}
              />
            </div>
          </button>
        </div>

        {/* Academic Association */}
        <div>
          <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider mb-3">
            Academic Association
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                <BookOpenIcon className="w-4 h-4 text-primary dark:text-brand-400" />
                <span>Module</span>
              </div>
              <p className="text-xs text-slate-900 dark:text-white font-medium">
                {material.module?.moduleName || `Module ID: ${material.moduleId}`}
              </p>
              {material.module?.courseId && (
                <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-0.5">
                  Course ID: {material.module.courseId}
                </span>
              )}
            </div>

            <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                <LayersIcon className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <span>Cohort / Batch</span>
              </div>
              <p className="text-xs text-slate-900 dark:text-white font-medium">
                {material.batch?.batchName || `Batch ID: ${material.batchId}`}
              </p>
              {material.batch?.courseId && (
                <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-0.5">
                  Course ID: {material.batch.courseId}
                </span>
              )}
            </div>

            <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                <CalendarIcon className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>Course Week</span>
              </div>
              <p className="text-xs text-slate-900 dark:text-white font-medium">
                {formatWeekLabel(material.weekNumber)}
              </p>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-0.5">
                {material.weekNumber
                  ? "Students find this under that week."
                  : "Shown under General, outside the week-by-week list."}
              </span>
            </div>
          </div>

          {/* Who can see it */}
          <div className="mt-3 p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            <div className="flex items-center justify-between gap-2 mb-1">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">Who Can See It</span>
              {onUpdateAudience && audienceDraft === null && (
                <button
                  type="button"
                  onClick={startAudienceEdit}
                  className="text-[11px] font-semibold text-primary hover:underline cursor-pointer"
                >
                  Change
                </button>
              )}
            </div>
            {audienceDraft === null ? (
              <p className="text-xs text-slate-900 dark:text-white font-medium m-0">
                {formatAudience(material.audienceTeams)}
                <span className="text-[11px] text-slate-500 dark:text-slate-400 font-normal"> in this batch</span>
              </p>
            ) : (
              <div className="flex flex-col gap-2 mt-1">
                <MaterialAudiencePicker
                  availableTeams={audienceTeamsOffered}
                  value={audienceDraft}
                  onChange={setAudienceDraft}
                  disabled={audienceSaving}
                />
                {audienceError && <span className="text-[11px] text-rose-600 dark:text-rose-400">{audienceError}</span>}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={saveAudience}
                    disabled={audienceSaving}
                    className="px-3 py-1.5 rounded-lg bg-primary text-on-primary text-[11px] font-bold disabled:opacity-60 cursor-pointer"
                  >
                    {audienceSaving ? "Saving..." : "Save"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAudienceDraft(null);
                      setEditingMaterialId(null);
                    }}
                    disabled={audienceSaving}
                    className="px-3 py-1.5 rounded-lg text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Source text behind a generated summary PDF */}
        {material.materialType === "TEXT" && material.textContent && (
          <div>
            <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider mb-3">
              Summary Source
            </h4>
            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              <pre className="text-[11px] text-slate-700 dark:text-slate-300 whitespace-pre-wrap font-mono leading-relaxed max-h-64 overflow-y-auto">
                {material.textContent}
              </pre>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                Students receive this as a generated PDF.
              </span>
            </div>
          </div>
        )}

        {/* File & Resource Info */}
        <div>
          <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider mb-3">
            File &amp; Storage Details
          </h4>
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3 text-xs">
            <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
              <span className="text-slate-500 dark:text-slate-400">Content Type</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {MATERIAL_TYPE_LABELS[material.materialType] || material.materialType}
              </span>
            </div>

            {material.fileName && (
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800 gap-4">
                <span className="text-slate-500 dark:text-slate-400 shrink-0">File Name</span>
                <span className="font-medium text-slate-800 dark:text-slate-200 truncate" title={material.fileName}>
                  {material.fileName}
                </span>
              </div>
            )}

            {fileSize && (
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500 dark:text-slate-400">File Size</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">{fileSize}</span>
              </div>
            )}

            {material.version && (
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500 dark:text-slate-400">Curriculum Version</span>
                <span className="font-mono text-slate-800 dark:text-slate-200">v{material.version}</span>
              </div>
            )}

            {material.pageCount && material.pageCount > 0 ? (
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500 dark:text-slate-400">Page Count</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">{material.pageCount} pages</span>
              </div>
            ) : null}

            {material.deadlineAt && (
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500 dark:text-slate-400">Completion Deadline</span>
                <span className="font-semibold text-amber-800 dark:text-amber-400">
                  {new Date(material.deadlineAt).toLocaleString()}
                </span>
              </div>
            )}

            <div className="pt-1">
              <span className="text-slate-500 dark:text-slate-400 block mb-1">
                {isLink ? "External Resource URL:" : "Stored Object (private):"}
              </span>
              <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800 font-mono text-[11px] text-slate-700 dark:text-slate-300 break-all select-all border border-slate-200 dark:border-slate-700">
                {material.fileUrl || "No direct URL configured"}
              </div>
              {!isLink && (
                <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-1.5">
                  This object is not publicly readable. Use the download button above,
                  which issues a short-lived signed link.
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Audit & Upload Info */}
        <div>
          <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider mb-3">
            Audit Trail
          </h4>
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2 text-xs">
            <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
              <span className="flex items-center gap-1.5">
                <CalendarIcon className="w-3.5 h-3.5 text-slate-400" />
                Uploaded On
              </span>
              <span className="font-medium text-slate-800 dark:text-slate-200">
                {new Date(material.uploadedAt).toLocaleString()}
              </span>
            </div>

            <div className="flex items-center justify-between text-slate-600 dark:text-slate-400 gap-4">
              <span className="flex items-center gap-1.5 shrink-0">
                <UsersIcon className="w-3.5 h-3.5 text-slate-400" />
                Uploaded By
              </span>
              <span className="font-medium text-slate-800 dark:text-slate-200 text-right">
                {material.uploader?.fullName || `User ID: ${material.uploadedBy}`}
                {material.uploader?.email ? ` (${material.uploader.email})` : ""}
              </span>
            </div>
          </div>
        </div>
      </div>
    </Drawer>
  );
}
