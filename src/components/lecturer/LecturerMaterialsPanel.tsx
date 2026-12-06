"use client";

import React, { useCallback, useEffect, useState } from "react";
import { ExternalLink, FileText, Plus, Trash2, Upload } from "lucide-react";
import { ConfirmationModal } from "@/components/ui/ConfirmationModal";
import { createMaterial, deleteMaterial, getMaterials } from "@/services/material.service";
import type { Material, MaterialCategory, MaterialType } from "@/types/material.types";

const CATEGORIES: { value: MaterialCategory; label: string }[] = [
  { value: "LECTURE_MATERIAL", label: "Lecture material" },
  { value: "SHORT_NOTE", label: "Short note" },
  { value: "SUMMARY", label: "Summary" },
  { value: "GUIDELINE", label: "Guideline" },
  { value: "OTHER", label: "Other" },
];
const TYPES: { value: MaterialType; label: string; hint: string }[] = [
  { value: "PDF", label: "PDF", hint: "Upload a PDF file" },
  { value: "DOCUMENT", label: "Document", hint: "Word, PowerPoint, Excel…" },
  { value: "IMAGE", label: "Image", hint: "PNG or JPG" },
  { value: "LINK", label: "Link", hint: "A web address" },
  { value: "TEXT", label: "Text note", hint: "Type the note here" },
];

const input =
  "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white";

/** A lecturer's materials for one batch: list, upload, remove */
export function LecturerMaterialsPanel({
  batchId,
  modules,
  durationWeeks,
}: {
  batchId: number;
  modules: { moduleId: number; moduleName: string }[];
  /** How many weeks the course runs; materials are filed under a week */
  durationWeeks?: number | null;
}) {
  const [items, setItems] = useState<Material[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [removing, setRemoving] = useState<Material | null>(null);

  const load = useCallback(
    () =>
      getMaterials({ batchId, limit: 100 }).then(
        (res) => setItems(res.data),
        (err) => setError(err instanceof Error ? err.message : "Could not load materials.")
      ),
    [batchId]
  );
  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-4">
      {error && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
        >
          <Plus className="h-4 w-4" /> Upload material
        </button>
      </div>
      {showForm && (
        <MaterialForm
          batchId={batchId}
          modules={modules}
          durationWeeks={durationWeeks ?? null}
          onDone={() => {
            setShowForm(false);
            load();
          }}
        />
      )}
      {!items ? (
        <p className="text-sm text-slate-500">Loading materials…</p>
      ) : items.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900">
          No materials for this batch yet. Students see what you upload in their Course Materials.
        </p>
      ) : (
        <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
          {items.map((m) => (
            <li key={m.materialId} className="flex flex-wrap items-center gap-3 px-4 py-3">
              <FileText className="h-5 w-5 shrink-0 text-brand-600" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-slate-800 dark:text-slate-100">{m.title}</p>
                <p className="truncate text-xs text-slate-500">
                  {m.weekNumber ? `Week ${m.weekNumber}` : "General"} ·{" "}
                  {CATEGORIES.find((c) => c.value === m.category)?.label ?? m.category} · {m.materialType}
                  {m.module?.moduleName ? ` · ${m.module.moduleName}` : ""} ·{" "}
                  {new Date(m.uploadedAt).toLocaleDateString([], { day: "numeric", month: "short", year: "numeric" })}
                  {m.visibility === "HIDDEN" && " · hidden"}
                </p>
                <p className="truncate text-xs text-slate-500">
                  {m.materialType === "LINK" || m.materialType === "TEXT"
                    ? "Opens in the LMS"
                    : m.allowDownload
                      ? "Students can download"
                      : "View only (no download)"}
                  {m.deadlineAt
                    ? ` · available until ${new Date(m.deadlineAt).toLocaleDateString([], { day: "numeric", month: "short", year: "numeric" })}`
                    : " · no expiry"}
                </p>
              </div>
              {m.materialType === "LINK" && m.fileUrl && (
                <a href={m.fileUrl} target="_blank" rel="noreferrer" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100" aria-label="Open link">
                  <ExternalLink className="h-4 w-4" />
                </a>
              )}
              <button
                type="button"
                onClick={() => setRemoving(m)}
                aria-label="Delete material"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <ConfirmationModal
        isOpen={Boolean(removing)}
        onClose={() => setRemoving(null)}
        onConfirm={async () => {
          if (!removing) return;
          try {
            await deleteMaterial(removing.materialId);
            await load();
          } catch (err) {
            setError(err instanceof Error ? err.message : "Could not delete the material.");
          } finally {
            setRemoving(null);
          }
        }}
        title="Delete this material?"
        message={`"${removing?.title ?? ""}" will be removed and students will no longer see it.`}
        confirmText="Delete"
        variant="danger"
      />
    </div>
  );
}

function MaterialForm({
  batchId,
  modules,
  durationWeeks,
  onDone,
}: {
  batchId: number;
  modules: { moduleId: number; moduleName: string }[];
  durationWeeks: number | null;
  onDone: () => void;
}) {
  const [weekNumber, setWeekNumber] = useState<number | "">("");
  const [availableUntil, setAvailableUntil] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [moduleId, setModuleId] = useState<number | "">(modules[0]?.moduleId ?? "");
  const [category, setCategory] = useState<MaterialCategory>("LECTURE_MATERIAL");
  const [materialType, setMaterialType] = useState<MaterialType>("PDF");
  const [file, setFile] = useState<File | null>(null);
  const [fileUrl, setFileUrl] = useState("");
  const [textContent, setTextContent] = useState("");
  const [allowDownload, setAllowDownload] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const needsFile = materialType === "PDF" || materialType === "DOCUMENT" || materialType === "IMAGE";
  // PDFs and images can be shown in the LMS without downloading; other files must be downloaded to open
  const canBeViewOnly = materialType === "PDF" || materialType === "IMAGE";
  const weeks = Array.from({ length: Math.max(1, Math.min(104, durationWeeks || 12)) }, (_, i) => i + 1);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!title.trim()) return setError("Enter a title.");
    if (!moduleId) return setError("Choose a module.");
    if (needsFile && !file) return setError("Choose a file to upload.");
    if (materialType === "LINK" && !/^https?:\/\/\S+$/i.test(fileUrl.trim())) return setError("Enter a full link starting with https://");
    if (materialType === "TEXT" && !textContent.trim()) return setError("Type the note.");
    if (availableUntil && new Date(`${availableUntil}T23:59:59`) < new Date()) return setError("The available-until date has already passed.");
    setSaving(true);
    try {
      await createMaterial({
        moduleId: Number(moduleId),
        batchId,
        category,
        materialType,
        title: title.trim(),
        description: description.trim() || undefined,
        file: needsFile ? file ?? undefined : undefined,
        fileUrl: materialType === "LINK" ? fileUrl.trim() : undefined,
        textContent: materialType === "TEXT" ? textContent : undefined,
        allowDownload: canBeViewOnly ? allowDownload : true,
        weekNumber: weekNumber === "" ? undefined : weekNumber,
        // The end of the chosen day, in the lecturer's time zone
        deadlineAt: availableUntil ? new Date(`${availableUntil}T23:59:59`).toISOString() : undefined,
      } as Parameters<typeof createMaterial>[0]);
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not upload the material.");
      setSaving(false);
    }
  };

  if (modules.length === 0) {
    return (
      <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
        This course has no modules yet. Ask the administrator to add one, then upload materials under it.
      </p>
    );
  }

  return (
    <form onSubmit={submit} className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-5 sm:grid-cols-2 dark:border-slate-800 dark:bg-slate-900">
      <label className="text-sm font-medium text-slate-700 sm:col-span-2 dark:text-slate-200">
        Title
        <input className={input} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} required />
      </label>
      <label className="text-sm font-medium text-slate-700 dark:text-slate-200">
        Module
        <select className={input} value={moduleId} onChange={(e) => setModuleId(Number(e.target.value))}>
          {modules.map((m) => (
            <option key={m.moduleId} value={m.moduleId}>
              {m.moduleName}
            </option>
          ))}
        </select>
      </label>
      <label className="text-sm font-medium text-slate-700 dark:text-slate-200">
        Category
        <select className={input} value={category} onChange={(e) => setCategory(e.target.value as MaterialCategory)}>
          {CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>
      </label>
      <label className="text-sm font-medium text-slate-700 dark:text-slate-200">
        Type
        <select className={input} value={materialType} onChange={(e) => setMaterialType(e.target.value as MaterialType)}>
          {TYPES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label} — {t.hint}
            </option>
          ))}
        </select>
      </label>
      <label className="text-sm font-medium text-slate-700 dark:text-slate-200">
        Week
        <select className={input} value={weekNumber} onChange={(e) => setWeekNumber(e.target.value ? Number(e.target.value) : "")}>
          <option value="">General (not a particular week)</option>
          {weeks.map((w) => (
            <option key={w} value={w}>
              Week {w}
            </option>
          ))}
        </select>
      </label>
      <label className="text-sm font-medium text-slate-700 dark:text-slate-200">
        Available until (optional)
        <input className={input} type="date" value={availableUntil} onChange={(e) => setAvailableUntil(e.target.value)} />
        <span className="mt-1 block text-xs font-normal text-slate-500">
          {availableUntil ? "Students cannot open it after this day." : "Empty: students can open it for as long as they are enrolled."}
        </span>
      </label>
      {needsFile && (
        <fieldset className="text-sm text-slate-700 sm:col-span-2 dark:text-slate-200">
          <legend className="font-medium">Students can</legend>
          <div className="mt-1.5 flex flex-wrap gap-4">
            <label className="flex items-center gap-2">
              <input type="radio" checked={!canBeViewOnly || allowDownload} onChange={() => setAllowDownload(true)} />
              View and download
            </label>
            <label className={`flex items-center gap-2 ${canBeViewOnly ? "" : "opacity-50"}`}>
              <input type="radio" disabled={!canBeViewOnly} checked={canBeViewOnly && !allowDownload} onChange={() => setAllowDownload(false)} />
              View only, in the LMS
            </label>
          </div>
          <span className="mt-1 block text-xs text-slate-500">
            {canBeViewOnly
              ? "View only: the file opens inside the LMS with the student's name on it, with no download button."
              : "Word, PowerPoint and Excel files can only be opened by downloading them. To make one view only, save it as a PDF first."}
          </span>
        </fieldset>
      )}
      {needsFile && (
        <label className="text-sm font-medium text-slate-700 sm:col-span-2 dark:text-slate-200">
          File
          <span className="mt-1 flex items-center gap-2 rounded-lg border border-dashed border-slate-300 px-3 py-3 text-sm text-slate-500 dark:border-slate-700">
            <Upload className="h-4 w-4" />
            <input type="file" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="text-sm" />
          </span>
        </label>
      )}
      {materialType === "LINK" && (
        <label className="text-sm font-medium text-slate-700 sm:col-span-2 dark:text-slate-200">
          Link
          <input className={input} type="url" placeholder="https://…" value={fileUrl} onChange={(e) => setFileUrl(e.target.value)} />
        </label>
      )}
      {materialType === "TEXT" && (
        <label className="text-sm font-medium text-slate-700 sm:col-span-2 dark:text-slate-200">
          Note
          <textarea className={input} rows={6} value={textContent} onChange={(e) => setTextContent(e.target.value)} />
        </label>
      )}
      <label className="text-sm font-medium text-slate-700 sm:col-span-2 dark:text-slate-200">
        Description (optional)
        <textarea className={input} rows={2} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={2000} />
      </label>
      {error && <p className="text-sm text-red-600 sm:col-span-2">{error}</p>}
      <div className="flex justify-end sm:col-span-2">
        <button type="submit" disabled={saving} className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60">
          {saving ? "Uploading…" : "Upload"}
        </button>
      </div>
    </form>
  );
}
