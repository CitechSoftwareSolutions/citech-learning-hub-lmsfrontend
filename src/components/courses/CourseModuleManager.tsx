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

  const cardStyle = (m: CourseModule): React.CSSProperties => ({
    background: "linear-gradient(135deg,rgba(30,41,59,0.8),rgba(15,23,42,0.9))",
    border: "1px solid rgba(255,255,255,0.08)",
    borderRadius: "12px",
    padding: "16px",
    display: "flex",
    alignItems: "center",
    gap: "14px",
    cursor: "pointer",
    transition: "all 0.2s",
    opacity: deletingId === m.moduleId ? 0.5 : 1,
  });

  if (isLoading) {
    return (
      <div style={{ display: "flex", alignItems: "center", gap: "10px", padding: "20px 0", color: "#64748b", fontSize: "14px" }}>
        <div style={{ width: "16px", height: "16px", border: "2px solid rgba(99,102,241,0.3)", borderTopColor: "#6366f1", borderRadius: "50%", animation: "spin 0.8s linear infinite" }} />
        Loading modules...
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
      {/* Single module info banner */}
      {isSingleModule && modules.length === 0 && state.mode === "list" && (
        <div style={{ padding: "12px 16px", background: "rgba(99,102,241,0.08)", border: "1px solid rgba(99,102,241,0.2)", borderRadius: "10px", fontSize: "13px", color: "#94a3b8" }}>
          <strong style={{ color: "#a5b4fc" }}>No modules yet.</strong> Add curriculum to run this as a single unified course, or add multiple modules for a modular curriculum.
        </div>
      )}
      {isSingleModule && modules.length === 1 && state.mode === "list" && (
        <div style={{ padding: "12px 16px", background: "rgba(34,197,94,0.08)", border: "1px solid rgba(34,197,94,0.25)", borderRadius: "10px", fontSize: "13px", color: "#94a3b8" }}>
          <strong style={{ color: "#86efac" }}>Single Unified Course</strong> — This course operates directly as a unified curriculum (no separate module labels or badges shown to students). Click below to edit banner photo or curriculum. Add another module below if you wish to convert to a multi-module course.
        </div>
      )}

      {/* Error states */}
      {fetchError && <div style={{ padding: "10px 14px", background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", borderRadius: "8px", color: "#f87171", fontSize: "13px" }}>{fetchError}</div>}
      {deleteError && <div style={{ padding: "10px 14px", background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", borderRadius: "8px", color: "#f87171", fontSize: "13px" }}>{deleteError}</div>}

      {/* Module list */}
      {state.mode === "list" && modules.length > 0 && (
        <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
          {modules.map((m) => (
            <div key={m.moduleId} style={cardStyle(m)} onClick={() => setState({ mode: "edit", module: m })}>
              {/* Order badge / icon */}
              <div style={{ width: "32px", height: "32px", borderRadius: "8px", background: modules.length > 1 ? "linear-gradient(135deg,#6366f1,#8b5cf6)" : "linear-gradient(135deg,#3b82f6,#2563eb)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, fontSize: "13px", fontWeight: 700, color: "white" }}>
                {modules.length > 1 ? (
                  m.moduleOrder
                ) : (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
                )}
              </div>
              {/* Banner thumbnail */}
              {m.bannerImageUrl && (
                <div style={{ width: "44px", height: "44px", borderRadius: "6px", overflow: "hidden", flexShrink: 0 }}>
                  <img src={m.bannerImageUrl} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                </div>
              )}
              {/* Info */}
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: "14px", fontWeight: 600, color: "#e2e8f0", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{m.moduleName}</div>
                {m.description && <div style={{ fontSize: "12px", color: "#64748b", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", marginTop: "2px" }}>{m.description}</div>}
                <div style={{ display: "flex", gap: "6px", marginTop: "4px" }}>
                  {m.curriculumText && <span style={{ fontSize: "10px", padding: "1px 6px", background: "rgba(99,102,241,0.2)", color: "#a5b4fc", borderRadius: "4px" }}>Text</span>}
                  {m.curriculumPdfUrl && <span style={{ fontSize: "10px", padding: "1px 6px", background: "rgba(239,68,68,0.15)", color: "#f87171", borderRadius: "4px" }}>PDF</span>}
                  <span style={{ fontSize: "10px", padding: "1px 6px", background: m.status === "ACTIVE" ? "rgba(34,197,94,0.15)" : "rgba(239,68,68,0.15)", color: m.status === "ACTIVE" ? "#86efac" : "#f87171", borderRadius: "4px" }}>{m.status}</span>
                </div>
              </div>
              {/* Edit icon */}
              <div style={{ color: "#475569", flexShrink: 0 }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
              </div>
            </div>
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
          style={{ display: "flex", alignItems: "center", gap: "8px", padding: "10px 18px", background: "linear-gradient(135deg,rgba(99,102,241,0.2),rgba(139,92,246,0.2))", border: "1px dashed rgba(99,102,241,0.4)", borderRadius: "10px", color: "#a5b4fc", fontSize: "13px", fontWeight: 600, cursor: "pointer", width: "fit-content", transition: "all 0.2s" }}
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
