"use client";

import React, { useState, useEffect, useCallback } from "react";
import { CourseModule } from "@/types/course.types";
import { getModulesByCourseId, deleteCourseModule } from "@/services/course.service";
import { CourseModuleCard } from "./CourseModuleCard";
import { ConfirmationModal } from "../ui/ConfirmationModal";

interface CourseModuleManagerProps {
  courseId: number;
}

type ManagerState =
  | { mode: "list" }
  | { mode: "create" }
  | { mode: "edit"; module: CourseModule };

export function CourseModuleManager({ courseId }: CourseModuleManagerProps) {
  const [modules, setModules] = useState<CourseModule[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [state, setState] = useState<ManagerState>({ mode: "list" });
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const loadModules = useCallback(async () => {
    setIsLoading(true);
    setFetchError(null);
    try {
      const data = await getModulesByCourseId(courseId);
      setModules(data);
    } catch (err: unknown) {
      setFetchError(err instanceof Error ? err.message : "Failed to load modules.");
    } finally {
      setIsLoading(false);
    }
  }, [courseId]);

  useEffect(() => { loadModules(); }, [loadModules]);

  const handleSaved = (saved: CourseModule) => {
    setModules((prev) => {
      const exists = prev.findIndex((m) => m.moduleId === saved.moduleId);
      if (exists >= 0) {
        const updated = [...prev];
        updated[exists] = saved;
        return updated.sort((a, b) => a.moduleOrder - b.moduleOrder);
      }
      return [...prev, saved].sort((a, b) => a.moduleOrder - b.moduleOrder);
    });
    setState({ mode: "list" });
  };

  const handleDelete = (moduleId: number) => {
    setConfirmDeleteId(moduleId);
  };

  const executeDelete = async () => {
    if (!confirmDeleteId) return;
    const moduleId = confirmDeleteId;
    setDeletingId(moduleId);
    setDeleteError(null);
    setConfirmDeleteId(null);
    try {
      await deleteCourseModule(courseId, moduleId);
      setModules((prev) => prev.filter((m) => m.moduleId !== moduleId));
      if (state.mode === "edit" && state.module.moduleId === moduleId) {
        setState({ mode: "list" });
      }
    } catch (err: unknown) {
      setDeleteError(err instanceof Error ? err.message : "Failed to delete module.");
    } finally {
      setDeletingId(null);
    }
  };

  const isSingleModule = modules.length <= 1;

  const note = "rounded-xl border px-4 py-3 text-xs leading-relaxed";
  const errorNote = "rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300";

  if (isLoading) {
    return (
      <div className="flex items-center gap-2.5 py-5 text-sm text-slate-500">
        <div className="h-4 w-4 animate-spin rounded-full border-2 border-brand-200 border-t-brand-600" />
        Loading modules...
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {/* Single module info banner */}
      {isSingleModule && modules.length === 0 && state.mode === "list" && (
        <div className={`${note} border-brand-200 bg-brand-50 text-slate-600 dark:border-brand-900 dark:bg-brand-950/30 dark:text-slate-300`}>
          <strong className="text-brand-700 dark:text-brand-300">No modules yet.</strong> Add curriculum to run this as a single
          unified course, or add multiple modules for a modular curriculum.
        </div>
      )}
      {isSingleModule && modules.length === 1 && state.mode === "list" && (
        <div className={`${note} border-emerald-200 bg-emerald-50 text-slate-600 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-slate-300`}>
          <strong className="text-emerald-700 dark:text-emerald-300">Single unified course</strong>: students see one curriculum
          without module labels. Click the module to edit its banner or curriculum, or add another module to make it a
          multi-module course.
        </div>
      )}

      {/* Error states */}
      {fetchError && <div className={errorNote}>{fetchError}</div>}
      {deleteError && <div className={errorNote}>{deleteError}</div>}

      {/* Module list */}
      {state.mode === "list" && modules.length > 0 && (
        <div className="flex flex-col gap-2">
          {modules.map((m) => (
            <button
              type="button"
              key={m.moduleId}
              onClick={() => setState({ mode: "edit", module: m })}
              className={`group flex w-full items-center gap-3.5 rounded-xl border border-slate-200 bg-white p-3.5 text-left shadow-2xs transition-all hover:border-brand-300 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:hover:border-brand-700 ${
                deletingId === m.moduleId ? "opacity-50" : ""
              }`}
            >
              {/* Order badge / icon */}
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-600 text-[13px] font-bold text-white">
                {modules.length > 1 ? (
                  m.moduleOrder
                ) : (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
                )}
              </div>
              {/* Banner thumbnail */}
              {m.bannerImageUrl && (
                <div className="h-11 w-11 shrink-0 overflow-hidden rounded-md">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={m.bannerImageUrl} alt="" className="h-full w-full object-cover" />
                </div>
              )}
              {/* Info */}
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-semibold text-slate-900 dark:text-white">{m.moduleName}</div>
                {m.description && <div className="mt-0.5 truncate text-xs text-slate-500">{m.description}</div>}
                <div className="mt-1 flex gap-1.5">
                  {m.curriculumText && <span className="rounded bg-brand-50 px-1.5 py-px text-[10px] font-semibold text-brand-700 dark:bg-brand-950 dark:text-brand-300">Text</span>}
                  {m.curriculumPdfUrl && <span className="rounded bg-rose-50 px-1.5 py-px text-[10px] font-semibold text-rose-700 dark:bg-rose-950 dark:text-rose-300">PDF</span>}
                  <span
                    className={`rounded px-1.5 py-px text-[10px] font-semibold ${
                      m.status === "ACTIVE"
                        ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                        : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                    }`}
                  >
                    {m.status === "ACTIVE" ? "Active" : "Inactive"}
                  </span>
                </div>
              </div>
              {/* Edit icon */}
              <div className="shrink-0 text-slate-400 transition-colors group-hover:text-brand-600">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Create / Edit form */}
      {state.mode === "create" && (
        <CourseModuleCard courseId={courseId} module={null} onSaved={handleSaved} onCancel={() => setState({ mode: "list" })} />
      )}
      {state.mode === "edit" && (
        <CourseModuleCard courseId={courseId} module={state.module} onSaved={handleSaved} onCancel={() => setState({ mode: "list" })} onDelete={handleDelete} />
      )}

      {/* Add Module button */}
      {state.mode === "list" && (
        <button
          type="button"
          onClick={() => setState({ mode: "create" })}
          className="flex w-fit items-center gap-2 rounded-xl border border-dashed border-brand-300 bg-brand-50 px-4 py-2.5 text-[13px] font-semibold text-brand-700 transition-colors hover:bg-brand-100 dark:border-brand-800 dark:bg-brand-950/40 dark:text-brand-300"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>
          Add Module
        </button>
      )}

      {/* Delete Module Confirmation Modal */}
      <ConfirmationModal
        isOpen={confirmDeleteId !== null}
        onClose={() => setConfirmDeleteId(null)}
        onConfirm={executeDelete}
        title="Delete Module?"
        message="Are you sure you want to delete this module? This action cannot be undone."
        confirmText="Yes, Delete Module"
        variant="danger"
        isLoading={deletingId !== null}
      />
    </div>
  );
}
