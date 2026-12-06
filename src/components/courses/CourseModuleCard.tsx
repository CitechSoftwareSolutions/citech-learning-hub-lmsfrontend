"use client";

import React, { useState, useRef } from "react";
import { CourseModule, CreateModuleInput, UpdateModuleInput } from "@/types/course.types";
import { createCourseModule, updateCourseModule } from "@/services/course.service";
import { ConfirmationModal } from "../ui/ConfirmationModal";

interface CourseModuleCardProps {
  courseId: number;
  module?: CourseModule | null;
  onSaved: (module: CourseModule) => void;
  onCancel: () => void;
  onDelete?: (moduleId: number) => void;
}

type CurriculumTab = "text" | "pdf";

export function CourseModuleCard({
  courseId,
  module,
  onSaved,
  onCancel,
  onDelete,
}: CourseModuleCardProps) {
  const isEditing = Boolean(module);

  const [moduleName, setModuleName] = useState(module?.moduleName ?? "");
  const [description, setDescription] = useState(module?.description ?? "");
  const [status, setStatus] = useState<"ACTIVE" | "INACTIVE">(module?.status ?? "ACTIVE");
  const [curriculumTab, setCurriculumTab] = useState<CurriculumTab>(
    module?.curriculumPdfUrl && !module?.curriculumText ? "pdf" : "text"
  );
  const [curriculumText, setCurriculumText] = useState(module?.curriculumText ?? "");
  const [curriculumPdfUrl] = useState(module?.curriculumPdfUrl ?? "");
  const [bannerPreview, setBannerPreview] = useState<string | null>(module?.bannerImageUrl ?? null);
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const bannerInputRef = useRef<HTMLInputElement>(null);
  const [curriculumFile, setCurriculumFile] = useState<File | null>(null);
  const [curriculumFileName, setCurriculumFileName] = useState<string>(
    module?.curriculumPdfUrl ? "Current PDF uploaded" : ""
  );
  const curriculumInputRef = useRef<HTMLInputElement>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmSaveOpen, setConfirmSaveOpen] = useState(false);

  const handleBannerChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBannerFile(file);
    const reader = new FileReader();
    reader.onload = (ev) => setBannerPreview(ev.target?.result as string);
    reader.readAsDataURL(file);
  };

  const handleCurriculumPdfChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCurriculumFile(file);
    setCurriculumFileName(file.name);
  };

  const handleSave = () => {
    if (!moduleName.trim()) { setError("Module name is required."); return; }
    setError(null);
    if (isEditing) {
      setConfirmSaveOpen(true);
    } else {
      executeSave();
    }
  };

  const executeSave = async () => {
    setConfirmSaveOpen(false);
    setIsSaving(true);
    try {
      let saved: CourseModule;
      const curriculumTextValue = curriculumTab === "text" ? curriculumText : "";
      if (isEditing && module) {
        const input: UpdateModuleInput = { moduleName: moduleName.trim(), description: description.trim() || null, status, curriculumText: curriculumTextValue || null };
        saved = await updateCourseModule(courseId, module.moduleId, input, bannerFile, curriculumTab === "pdf" ? curriculumFile : null);
      } else {
        const input: CreateModuleInput = { moduleName: moduleName.trim(), description: description.trim() || null, status, curriculumText: curriculumTextValue || null };
        saved = await createCourseModule(courseId, input, bannerFile, curriculumTab === "pdf" ? curriculumFile : null);
      }
      onSaved(saved);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to save module.");
    } finally {
      setIsSaving(false);
    }
  };

  const field =
    "w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white";
  const label = "mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300";
  const uploadButton =
    "flex items-center gap-2 rounded-lg border border-dashed border-brand-300 bg-brand-50 px-4 py-2 text-[13px] font-medium text-brand-700 hover:bg-brand-100 dark:border-brand-800 dark:bg-brand-950/40 dark:text-brand-300";

  return (
    <div className="rounded-2xl border border-brand-200 bg-white p-6 shadow-sm dark:border-brand-900 dark:bg-slate-900">
      <div className="mb-5 flex items-center gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-600 text-white">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
        </div>
        <h3 className="m-0 text-[15px] font-semibold text-slate-900 dark:text-white">{isEditing ? `Edit: ${module?.moduleName}` : "Add New Module"}</h3>
      </div>
      {error && <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[13px] text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">{error}</div>}
      <div className="flex flex-col gap-4">
        <div>
          <label className={label}>Module Name <span className="text-rose-600">*</span></label>
          <input type="text" value={moduleName} onChange={(e) => setModuleName(e.target.value)} placeholder="e.g. Binary Numbers" className={field} />
        </div>
        <div>
          <label className={label}>Description</label>
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Brief description of this module..." rows={3} className={`${field} resize-y`} />
        </div>
        <div>
          <label className={label}>Banner Image</label>
          {bannerPreview && (
            <div className="mb-2.5 max-h-40 overflow-hidden rounded-lg border border-slate-200 dark:border-slate-800">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={bannerPreview} alt="Banner preview" className="block h-40 w-full object-cover" />
            </div>
          )}
          <button type="button" onClick={() => bannerInputRef.current?.click()} className={uploadButton}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
            {bannerPreview ? "Change Banner" : "Upload Banner Image"} <span className="text-[11px] text-slate-500">(JPEG, PNG, WebP)</span>
          </button>
          <input ref={bannerInputRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="hidden" onChange={handleBannerChange} />
        </div>
        <div>
          <label className={label}>Curriculum</label>
          <div className="mb-2.5 flex w-fit gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
            {(["text", "pdf"] as CurriculumTab[]).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setCurriculumTab(tab)}
                className={`rounded-md px-4 py-1.5 text-xs font-semibold transition-colors ${
                  curriculumTab === tab ? "bg-brand-600 text-white" : "text-slate-600 hover:text-slate-900 dark:text-slate-300"
                }`}
              >
                {tab === "text" ? "Text" : "PDF"}
              </button>
            ))}
          </div>
          {curriculumTab === "text" ? (
            <textarea value={curriculumText} onChange={(e) => setCurriculumText(e.target.value)} placeholder="Topics covered in this module, one per line..." rows={5} className={`${field} resize-y font-mono text-[13px] leading-relaxed`} />
          ) : (
            <div>
              {(curriculumFileName || curriculumPdfUrl) && (
                <div className="mb-2 flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-[13px] text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                  {curriculumFileName || "PDF uploaded"}
                  {curriculumPdfUrl && !curriculumFile && (
                    <a href={curriculumPdfUrl} target="_blank" rel="noopener noreferrer" className="ml-auto text-[11px] text-brand-600 underline">
                      View current
                    </a>
                  )}
                </div>
              )}
              <button type="button" onClick={() => curriculumInputRef.current?.click()} className={uploadButton}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                {curriculumFileName ? "Replace PDF" : "Upload Curriculum PDF"}
              </button>
              <input ref={curriculumInputRef} type="file" accept="application/pdf" className="hidden" onChange={handleCurriculumPdfChange} />
            </div>
          )}
        </div>
        <div className="flex items-center gap-3">
          <label className={`${label} mb-0`}>Status</label>
          <button
            type="button"
            onClick={() => setStatus(status === "ACTIVE" ? "INACTIVE" : "ACTIVE")}
            className={`flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
              status === "ACTIVE"
                ? "border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                : "border-slate-300 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
            }`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${status === "ACTIVE" ? "bg-emerald-500" : "bg-slate-400"}`} />
            {status === "ACTIVE" ? "Active" : "Inactive"}
          </button>
        </div>
      </div>
      <div className="mt-5 flex justify-end gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
        {isEditing && onDelete && module && (
          <button type="button" onClick={() => onDelete(module.moduleId)} disabled={isSaving} className="mr-auto rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-[13px] font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-60 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
            Delete Module
          </button>
        )}
        <button type="button" onClick={onCancel} disabled={isSaving} className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-[13px] font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
          Cancel
        </button>
        <button type="button" onClick={handleSave} disabled={isSaving} className="rounded-lg bg-brand-600 px-5 py-2 text-[13px] font-semibold text-white shadow-sm hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60">
          {isSaving ? "Saving..." : isEditing ? "Save Changes" : "Add Module"}
        </button>
      </div>

      <ConfirmationModal
        isOpen={confirmSaveOpen}
        title="Save Module Changes?"
        message={`Are you sure you want to save changes to module "${module?.moduleName}"?`}
        confirmLabel="Yes, Save"
        cancelLabel="Cancel"
        variant="primary"
        isLoading={isSaving}
        onConfirm={executeSave}
        onCancel={() => setConfirmSaveOpen(false)}
      />
    </div>
  );
}

