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

  const inputStyle: React.CSSProperties = { width: "100%", padding: "10px 14px", background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "8px", color: "#e2e8f0", fontSize: "14px", outline: "none", boxSizing: "border-box" };
  const labelStyle: React.CSSProperties = { display: "block", fontSize: "12px", fontWeight: 600, color: "#94a3b8", marginBottom: "6px", textTransform: "uppercase", letterSpacing: "0.05em" };

  return (
    <div style={{ background: "linear-gradient(135deg,rgba(30,41,59,0.95),rgba(15,23,42,0.98))", border: "1px solid rgba(99,102,241,0.3)", borderRadius: "16px", padding: "24px", boxShadow: "0 8px 32px rgba(0,0,0,0.4)" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "20px" }}>
        <div style={{ width: "36px", height: "36px", borderRadius: "10px", background: "linear-gradient(135deg,#6366f1,#8b5cf6)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
        </div>
        <h3 style={{ margin: 0, fontSize: "15px", fontWeight: 600, color: "#e2e8f0" }}>{isEditing ? `Edit: ${module?.moduleName}` : "Add New Module"}</h3>
      </div>
      {error && <div style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", borderRadius: "8px", padding: "10px 14px", marginBottom: "16px", color: "#f87171", fontSize: "13px" }}>{error}</div>}
      <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
        <div><label style={labelStyle}>Module Name <span style={{ color: "#f87171" }}>*</span></label><input type="text" value={moduleName} onChange={(e) => setModuleName(e.target.value)} placeholder="e.g. Applied Basic Sciences" style={inputStyle} /></div>
        <div><label style={labelStyle}>Description</label><textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Brief description of this module..." rows={3} style={{ ...inputStyle, resize: "vertical", fontFamily: "inherit" }} /></div>
        <div>
          <label style={labelStyle}>Banner Image</label>
          {bannerPreview && <div style={{ marginBottom: "10px", borderRadius: "8px", overflow: "hidden", border: "1px solid rgba(255,255,255,0.1)", maxHeight: "160px" }}><img src={bannerPreview} alt="Banner preview" style={{ width: "100%", height: "160px", objectFit: "cover", display: "block" }} /></div>}
          <button type="button" onClick={() => bannerInputRef.current?.click()} style={{ display: "flex", alignItems: "center", gap: "8px", padding: "9px 16px", background: "rgba(99,102,241,0.15)", border: "1px dashed rgba(99,102,241,0.4)", borderRadius: "8px", color: "#a5b4fc", fontSize: "13px", cursor: "pointer", fontWeight: 500 }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
            {bannerPreview ? "Change Banner" : "Upload Banner Image"} <span style={{ fontSize: "11px", color: "#64748b" }}>(JPEG, PNG, WebP)</span>
          </button>
          <input ref={bannerInputRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" style={{ display: "none" }} onChange={handleBannerChange} />
        </div>
        <div>
          <label style={labelStyle}>Curriculum</label>
          <div style={{ display: "flex", gap: "4px", marginBottom: "10px", background: "rgba(255,255,255,0.05)", borderRadius: "8px", padding: "3px", width: "fit-content" }}>
            {(["text", "pdf"] as CurriculumTab[]).map((tab) => (
              <button key={tab} type="button" onClick={() => setCurriculumTab(tab)} style={{ padding: "6px 16px", borderRadius: "6px", border: "none", cursor: "pointer", fontSize: "12px", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.05em", background: curriculumTab === tab ? "rgba(99,102,241,0.8)" : "transparent", color: curriculumTab === tab ? "white" : "#64748b", transition: "all 0.2s" }}>
                {tab === "text" ? "Text" : "PDF"}
              </button>
            ))}
          </div>
          {curriculumTab === "text" ? (
            <textarea value={curriculumText} onChange={(e) => setCurriculumText(e.target.value)} placeholder="Enter curriculum topics, learning objectives, etc..." rows={5} style={{ ...inputStyle, resize: "vertical", fontFamily: "monospace", fontSize: "13px", lineHeight: "1.6" }} />
          ) : (
            <div>
              {(curriculumFileName || curriculumPdfUrl) && <div style={{ display: "flex", alignItems: "center", gap: "8px", padding: "8px 12px", background: "rgba(34,197,94,0.1)", border: "1px solid rgba(34,197,94,0.2)", borderRadius: "6px", marginBottom: "8px", fontSize: "13px", color: "#86efac" }}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>{curriculumFileName || "PDF uploaded"}{curriculumPdfUrl && !curriculumFile && <a href={curriculumPdfUrl} target="_blank" rel="noopener noreferrer" style={{ marginLeft: "auto", color: "#60a5fa", fontSize: "11px", textDecoration: "underline" }}>View current</a>}</div>}
              <button type="button" onClick={() => curriculumInputRef.current?.click()} style={{ display: "flex", alignItems: "center", gap: "8px", padding: "9px 16px", background: "rgba(99,102,241,0.15)", border: "1px dashed rgba(99,102,241,0.4)", borderRadius: "8px", color: "#a5b4fc", fontSize: "13px", cursor: "pointer", fontWeight: 500 }}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>{curriculumFileName ? "Replace PDF" : "Upload Curriculum PDF"}</button>
              <input ref={curriculumInputRef} type="file" accept="application/pdf" style={{ display: "none" }} onChange={handleCurriculumPdfChange} />
            </div>
          )}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <label style={{ ...labelStyle, marginBottom: 0 }}>Status</label>
          <button type="button" onClick={() => setStatus(status === "ACTIVE" ? "INACTIVE" : "ACTIVE")} style={{ display: "flex", alignItems: "center", gap: "6px", padding: "5px 12px", borderRadius: "20px", border: "1px solid", cursor: "pointer", fontSize: "12px", fontWeight: 600, borderColor: status === "ACTIVE" ? "rgba(34,197,94,0.4)" : "rgba(239,68,68,0.4)", background: status === "ACTIVE" ? "rgba(34,197,94,0.1)" : "rgba(239,68,68,0.1)", color: status === "ACTIVE" ? "#86efac" : "#f87171" }}><div style={{ width: "7px", height: "7px", borderRadius: "50%", background: status === "ACTIVE" ? "#22c55e" : "#ef4444" }} />{status}</button>
        </div>
      </div>
      <div style={{ display: "flex", gap: "8px", marginTop: "20px", paddingTop: "16px", borderTop: "1px solid rgba(255,255,255,0.06)", justifyContent: "flex-end" }}>
        {isEditing && onDelete && module && <button type="button" onClick={() => onDelete(module.moduleId)} disabled={isSaving} style={{ padding: "9px 16px", borderRadius: "8px", border: "1px solid rgba(239,68,68,0.3)", background: "rgba(239,68,68,0.1)", color: "#f87171", fontSize: "13px", fontWeight: 600, cursor: "pointer", marginRight: "auto" }}>Delete Module</button>}
        <button type="button" onClick={onCancel} disabled={isSaving} style={{ padding: "9px 16px", borderRadius: "8px", border: "1px solid rgba(255,255,255,0.12)", background: "transparent", color: "#94a3b8", fontSize: "13px", fontWeight: 600, cursor: "pointer" }}>Cancel</button>
        <button type="button" onClick={handleSave} disabled={isSaving} style={{ padding: "9px 20px", borderRadius: "8px", border: "none", background: isSaving ? "rgba(99,102,241,0.5)" : "linear-gradient(135deg,#6366f1,#8b5cf6)", color: "white", fontSize: "13px", fontWeight: 600, cursor: isSaving ? "not-allowed" : "pointer", boxShadow: isSaving ? "none" : "0 4px 12px rgba(99,102,241,0.4)" }}>{isSaving ? "Saving..." : isEditing ? "Save Changes" : "Add Module"}</button>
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

