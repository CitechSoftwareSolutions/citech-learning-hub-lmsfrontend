import React, { useState, useEffect } from "react";
import { Modal } from "../ui/Modal";
import { Input } from "../ui/Input";
import { Button } from "../ui/Button";
import {
  CreateMaterialInput,
  CreateMaterialBulkInput,
  BulkMaterialQueueItem,
  MaterialCategory,
  MaterialType,
  MaterialVisibility,
  MATERIAL_CATEGORIES,
  MATERIAL_CATEGORY_LABELS,
  MATERIAL_CATEGORY_DESCRIPTIONS,
  MATERIAL_TYPE_LABELS,
  MATERIAL_TYPE_DESCRIPTIONS,
  MATERIAL_TYPE_ACCEPT,
  CATEGORY_ALLOWED_TYPES,
  isFileBackedType,
  formatWeekLabel,
  formatAudience,
  MAX_WEEK_NUMBER,
  StudentTeam,
} from "../../types/material.types";
import { MaterialAudiencePicker } from "./MaterialAudiencePicker";
import { getCourseTeams } from "../../utils/course";
import {
  AlertCircleIcon,
  EyeIcon,
  EyeOffIcon,
  LinkIcon,
  DownloadIcon,
  LockIcon,
  CheckCircleIcon,
  Trash2Icon,
  PlusIcon,
} from "../ui/Icons";
import { getMaterialTypeIcon, getMaterialCategoryIcon } from "./materialDisplay";
import { getCourses } from "../../services/course.service";
import { getBatches } from "../../services/batch.service";
import { createMaterialsBulk } from "../../services/material.service";
import { apiRequest } from "../../services/api";
import { Course } from "../../types/course.types";
import { Batch } from "../../types/batch.types";

interface CreateMaterialModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: CreateMaterialInput) => Promise<void>;
  onBulkSubmit?: (data: CreateMaterialBulkInput) => Promise<void>;
}

const MAX_FILE_SIZE_MB = 50;

export function CreateMaterialModal({
  isOpen,
  onClose,
  onSubmit,
  onBulkSubmit,
}: CreateMaterialModalProps) {
  // Step 1: Material Category & Delivery Type
  const [category, setCategory] = useState<MaterialCategory | null>(null);
  const [materialType, setMaterialType] = useState<MaterialType | null>(null);

  // Common metadata fields
  const [description, setDescription] = useState("");
  const [moduleId, setModuleId] = useState<number | "">("");
  const [batchId, setBatchId] = useState<number | "">("");
  const [selectedCourseId, setSelectedCourseId] = useState<number | "">("");
  const [visibility, setVisibility] = useState<MaterialVisibility>("VISIBLE");
  const [allowDownload, setAllowDownload] = useState(true);
  const [deadlineAt, setDeadlineAt] = useState("");
  // Which week of the course these materials belong to. "" means no particular
  // week, which is a legitimate choice, not an unfinished form.
  const [weekNumber, setWeekNumber] = useState<number | "">("");

  // Where it goes: one batch, or several batches of the course at once
  const [targetMode, setTargetMode] = useState<"BATCH" | "COURSE">("BATCH");
  const [selectedBatchIds, setSelectedBatchIds] = useState<number[]>([]);
  // Who in those batches may see it. [] means everyone
  const [audienceTeams, setAudienceTeams] = useState<StudentTeam[]>([]);

  // Multi-material bulk queue state
  const [queuedItems, setQueuedItems] = useState<BulkMaterialQueueItem[]>([]);

  // Single-item fallback inputs (when queue is empty or for Link/Text types)
  const [singleTitle, setSingleTitle] = useState("");
  const [singleFileUrl, setSingleFileUrl] = useState("");
  const [singleTextContent, setSingleTextContent] = useState("");

  // Domain data options
  const [courses, setCourses] = useState<Course[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [modules, setModules] = useState<{ moduleId: number; moduleName: string }[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Load available Courses and Batches when modal opens
  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;
    async function loadOptions() {
      const [courseList, batchList] = await Promise.all([
        getCourses().catch(() => []),
        getBatches().catch(() => []),
      ]);
      if (isMounted) {
        setCourses(courseList);
        setBatches(batchList);
      }
    }

    loadOptions();
    return () => {
      isMounted = false;
    };
  }, [isOpen]);

  // Two-way dependent filtering:
  // 1. Available batches filtered by selected course
  const availableBatches = selectedCourseId
    ? batches.filter((b) => Number(b.courseId) === Number(selectedCourseId))
    : batches;

  // 2. Available courses filtered by selected batch
  const selectedBatch = batches.find((b) => Number(b.batchId) === Number(batchId));
  const availableCourses = selectedBatch && selectedBatch.courseId
    ? courses.filter((c) => Number(c.courseId) === Number(selectedBatch.courseId))
    : courses;

  // Auto-select batch if there is only 1 available batch for the selected course
  useEffect(() => {
    if (selectedCourseId) {
      const filtered = batches.filter((b) => Number(b.courseId) === Number(selectedCourseId));
      if (filtered.length === 1 && (!batchId || !filtered.some((b) => Number(b.batchId) === Number(batchId)))) {
        setBatchId(filtered[0].batchId);
      }
    }
  }, [selectedCourseId, batches, batchId]);

  // Handler when user selects a Course: auto-filters available batches & resets module
  const handleCourseChange = (newCourseId: number | "") => {
    setSelectedCourseId(newCourseId);
    setModuleId("");
    // A week, the chosen batches and the teams only mean something within
    // their course, so none of them carry over.
    setWeekNumber("");
    setSelectedBatchIds([]);
    setAudienceTeams([]);

    if (newCourseId && batchId) {
      const isBatchValid = batches.some(
        (b) => Number(b.batchId) === Number(batchId) && Number(b.courseId) === Number(newCourseId)
      );
      if (!isBatchValid) {
        setBatchId("");
      }
    }
  };

  // Handler when user selects a Batch: auto-filters/sets parent course
  const handleBatchChange = (newBatchId: number | "") => {
    setBatchId(newBatchId);
    if (newBatchId) {
      const match = batches.find((b) => Number(b.batchId) === Number(newBatchId));
      if (match && match.courseId && Number(match.courseId) !== Number(selectedCourseId)) {
        setSelectedCourseId(match.courseId);
        setModuleId("");
        setAudienceTeams([]);
      }
    }
  };

  // Week options come from the course's own length, so an administrator cannot
  // file a material into a week the course does not have. A course with no
  // usable duration falls back to a free-typed number, bounded by the backend.
  const selectedCourse = courses.find((c) => Number(c.courseId) === Number(selectedCourseId));
  const courseWeekCount =
    selectedCourse && Number(selectedCourse.durationWeeks) > 0
      ? Math.min(Number(selectedCourse.durationWeeks), MAX_WEEK_NUMBER)
      : 0;

  // Teams the selected course offers (its Online/Physical x Individual/Group prices)
  const courseTeams = getCourseTeams(selectedCourse);
  const courseBatches = selectedCourseId
    ? batches.filter((b) => Number(b.courseId) === Number(selectedCourseId))
    : [];
  const allCourseBatchesSelected =
    courseBatches.length > 0 && courseBatches.every((b) => selectedBatchIds.includes(Number(b.batchId)));

  const toggleTargetBatch = (id: number) => {
    setSelectedBatchIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  // The batch(es) the upload goes to
  const targetBatchIds = targetMode === "COURSE" ? selectedBatchIds : batchId ? [Number(batchId)] : [];
  const hasTarget = targetBatchIds.length > 0;

  // Fetch modules when course changes
  // REQUIREMENT 1: If course has only 1 module (single unified course), auto-assign moduleId!
  const isSingleModule = modules.length === 1;

  useEffect(() => {
    if (!selectedCourseId) {
      setModules([]);
      setModuleId("");
      return;
    }
    let isMounted = true;
    async function loadModules() {
      try {
        const res = await apiRequest<{ data: Array<{ moduleId: number; moduleName: string }> }>(
          `/api/courses/${selectedCourseId}/modules`
        );
        if (isMounted && res.data && res.data.length > 0) {
          setModules(res.data);
          if (res.data.length === 1) {
            // SINGLE UNIFIED COURSE: Auto-select single module ID
            setModuleId(res.data[0].moduleId);
          } else {
            setModuleId("");
          }
        } else if (isMounted) {
          setModules([]);
          setModuleId("");
        }
      } catch {
        if (isMounted) {
          setModules([]);
          setModuleId("");
        }
      }
    }
    loadModules();
    return () => {
      isMounted = false;
    };
  }, [selectedCourseId]);

  // Reset form when modal closes
  useEffect(() => {
    if (!isOpen) {
      setCategory(null);
      setMaterialType(null);
      setDescription("");
      setSelectedCourseId("");
      setBatchId("");
      setModuleId("");
      setQueuedItems([]);
      setSingleTitle("");
      setSingleFileUrl("");
      setSingleTextContent("");
      setDeadlineAt("");
      setWeekNumber("");
      setTargetMode("BATCH");
      setSelectedBatchIds([]);
      setAudienceTeams([]);
      setVisibility("VISIBLE");
      setAllowDownload(true);
      setErrorMessage(null);
      setIsSubmitting(false);
    }
  }, [isOpen]);

  // Picking a category resets the format choice
  const handleCategorySelect = (nextCategory: MaterialCategory) => {
    setCategory(nextCategory);
    setErrorMessage(null);

    const allowed = CATEGORY_ALLOWED_TYPES[nextCategory];
    if (materialType && !allowed.includes(materialType)) {
      setMaterialType(null);
      setQueuedItems([]);
      setSingleFileUrl("");
      setSingleTextContent("");
    }
  };

  const handleTypeSelect = (nextType: MaterialType) => {
    setMaterialType(nextType);
    setQueuedItems([]);
    setErrorMessage(null);
  };

  const allowedTypes = category ? CATEGORY_ALLOWED_TYPES[category] : [];
  const accept = materialType ? MATERIAL_TYPE_ACCEPT[materialType] : undefined;

  // Handle multi-file selection from input
  const handleFilesSelected = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setErrorMessage(null);

    const newItems: BulkMaterialQueueItem[] = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];

      if (file.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
        setErrorMessage(
          `"${file.name}" is ${(file.size / (1024 * 1024)).toFixed(1)}MB. Maximum allowed file size is ${MAX_FILE_SIZE_MB}MB.`
        );
        return;
      }

      const cleanName = file.name.replace(/\.[^/.]+$/, "").replace(/[_-]/g, " ");
      const autoTitle = cleanName.charAt(0).toUpperCase() + cleanName.slice(1);

      newItems.push({
        id: `${Date.now()}-${Math.random()}-${i}`,
        file,
        title: autoTitle,
      });
    }

    setQueuedItems((prev) => [...prev, ...newItems]);
  };

  // Remove item from queue
  const handleRemoveQueuedItem = (id: string) => {
    setQueuedItems((prev) => prev.filter((item) => item.id !== id));
  };

  // Update item title in queue
  const handleUpdateQueuedTitle = (id: string, newTitle: string) => {
    setQueuedItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, title: newTitle } : item))
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!category) {
      setErrorMessage("Please choose a material category first.");
      return;
    }
    if (!materialType) {
      setErrorMessage("Please choose how this material will be delivered.");
      return;
    }
    if (!selectedCourseId) {
      setErrorMessage("Please select a Course.");
      return;
    }
    if (!moduleId || Number(moduleId) <= 0) {
      setErrorMessage("A valid Module is required.");
      return;
    }
    if (targetMode === "BATCH" && (!batchId || Number(batchId) <= 0)) {
      setErrorMessage("A valid Batch is required.");
      return;
    }
    if (targetMode === "COURSE" && selectedBatchIds.length === 0) {
      setErrorMessage("Select at least one batch of this course.");
      return;
    }

    // Determine payload items
    let finalItems: BulkMaterialQueueItem[] = [];

    if (materialType === "LINK") {
      const trimmed = singleFileUrl.trim();
      if (!trimmed) {
        setErrorMessage("Please provide a valid external resource URL.");
        return;
      }
      if (!/^https?:\/\/.+/i.test(trimmed)) {
        setErrorMessage("Please enter a valid HTTP or HTTPS URL (e.g. https://example.com/resource).");
        return;
      }
      if (!singleTitle.trim()) {
        setErrorMessage("Material title is required.");
        return;
      }
      finalItems = [{ id: "link-1", title: singleTitle.trim(), fileUrl: trimmed }];
    } else if (materialType === "TEXT") {
      if (!singleTextContent.trim()) {
        setErrorMessage("Please type the summary points. They are converted into a PDF for students.");
        return;
      }
      if (!singleTitle.trim()) {
        setErrorMessage("Material title is required.");
        return;
      }
      finalItems = [{ id: "text-1", title: singleTitle.trim(), textContent: singleTextContent }];
    } else {
      // File-backed types (PDF, DOCUMENT, IMAGE)
      if (queuedItems.length === 0) {
        setErrorMessage(`Please select at least one ${MATERIAL_TYPE_LABELS[materialType].toLowerCase()} to upload.`);
        return;
      }

      // Validate all items in queue
      for (const item of queuedItems) {
        if (!item.title.trim()) {
          setErrorMessage(`Title is required for file "${item.file?.name || 'uploaded file'}".`);
          return;
        }
      }
      finalItems = queuedItems;
    }

    setIsSubmitting(true);
    try {
      if (finalItems.length === 1 && !isFileBackedType(materialType)) {
        // Single non-file submit (or backwards compatible single upload)
        await onSubmit({
          moduleId: Number(moduleId),
          batchId: targetBatchIds[0],
          batchIds: targetMode === "COURSE" ? targetBatchIds : undefined,
          audienceTeams,
          category,
          materialType,
          title: finalItems[0].title,
          weekNumber: weekNumber === "" ? undefined : Number(weekNumber),
          description: description.trim() || undefined,
          file: finalItems[0].file,
          fileUrl: finalItems[0].fileUrl,
          textContent: finalItems[0].textContent,
          allowDownload,
          visibility,
          status: visibility === "VISIBLE" ? "ACTIVE" : "INACTIVE",
          deadlineAt: deadlineAt ? new Date(deadlineAt).toISOString() : undefined,
        });
      } else {
        // Bulk or multi-file creation
        const bulkPayload: CreateMaterialBulkInput = {
          moduleId: Number(moduleId),
          batchId: targetBatchIds[0],
          batchIds: targetMode === "COURSE" ? targetBatchIds : undefined,
          audienceTeams,
          category,
          materialType,
          weekNumber: weekNumber === "" ? undefined : Number(weekNumber),
          description: description.trim() || undefined,
          allowDownload,
          visibility,
          status: visibility === "VISIBLE" ? "ACTIVE" : "INACTIVE",
          deadlineAt: deadlineAt ? new Date(deadlineAt).toISOString() : undefined,
          items: finalItems,
        };

        if (onBulkSubmit) {
          await onBulkSubmit(bulkPayload);
        } else {
          await createMaterialsBulk(bulkPayload);
        }
      }

      onClose();
    } catch (err: unknown) {
      if (err instanceof Error) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage("Failed to save material(s). Please try again.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const CategoryIcon = getMaterialCategoryIcon();

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Upload Lecture Material"
      subtitle="Select category & target cohort, then upload one or multiple materials at once."
      maxWidth="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {errorMessage && (
          <div className="p-3 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 rounded-lg flex items-start gap-2 text-xs text-rose-800 dark:text-rose-300">
            <AlertCircleIcon className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* STEP 1 — Category */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
            <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-primary text-on-primary text-[10px] font-bold mr-1.5">
              1
            </span>
            Material Category *
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {MATERIAL_CATEGORIES.map((cat) => {
              const isSelected = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => handleCategorySelect(cat)}
                  aria-pressed={isSelected}
                  className={`flex flex-col items-start p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                    isSelected
                      ? "border-primary bg-primary/10 text-primary dark:text-brand-300 shadow-2xs ring-1 ring-primary dark:bg-primary/20"
                      : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50 hover:border-slate-300 dark:hover:border-slate-600"
                  }`}
                >
                  <span className="flex items-center gap-1.5 w-full">
                    <CategoryIcon
                      className={`w-4 h-4 shrink-0 ${isSelected ? "text-primary dark:text-brand-400" : "text-slate-400"}`}
                    />
                    <span className="text-[11px] font-semibold leading-tight">
                      {MATERIAL_CATEGORY_LABELS[cat]}
                    </span>
                    {isSelected && (
                      <CheckCircleIcon className="w-3.5 h-3.5 text-primary dark:text-brand-400 ml-auto shrink-0" />
                    )}
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 leading-tight">
                    {MATERIAL_CATEGORY_DESCRIPTIONS[cat]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* STEP 2 — Delivery Format */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
            <span
              className={`inline-flex items-center justify-center w-4 h-4 rounded-full text-[10px] font-bold mr-1.5 ${
                category ? "bg-primary text-on-primary" : "bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400"
              }`}
            >
              2
            </span>
            Content Type *
          </label>

          {!category ? (
            <div className="p-4 rounded-xl border border-dashed border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/40 text-center">
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                Pick a category above to see the available content types.
              </span>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {allowedTypes.map((type) => {
                const Icon = getMaterialTypeIcon(type);
                const isSelected = materialType === type;
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => handleTypeSelect(type)}
                    aria-pressed={isSelected}
                    className={`flex flex-col items-center justify-center p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                      isSelected
                        ? "border-primary bg-primary/10 text-primary dark:text-brand-300 font-semibold shadow-2xs ring-1 ring-primary dark:bg-primary/20"
                        : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50 hover:border-slate-300 dark:hover:border-slate-600"
                    }`}
                    title={MATERIAL_TYPE_DESCRIPTIONS[type]}
                  >
                    <Icon
                      className={`w-4 h-4 mb-1 ${isSelected ? "text-primary dark:text-brand-400" : "text-slate-400"}`}
                    />
                    <span className="text-[11px] font-medium leading-tight">
                      {MATERIAL_TYPE_LABELS[type]}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {materialType && (
            <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5 block">
              {MATERIAL_TYPE_DESCRIPTIONS[materialType]}
            </span>
          )}
        </div>

        {/* STEP 3a — Send to one batch, or to several batches of a course */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
            Send To *
          </label>
          <div className="grid grid-cols-2 gap-2">
            {([
              ["BATCH", "One Batch", "Pick a single batch"],
              ["COURSE", "Course", "Pick some or all of its batches"],
            ] as const).map(([mode, label, hint]) => (
              <button
                key={mode}
                type="button"
                onClick={() => {
                  setTargetMode(mode);
                  setErrorMessage(null);
                }}
                className={`p-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                  targetMode === mode
                    ? "border-primary bg-primary/5 ring-1 ring-primary"
                    : "border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600"
                }`}
              >
                <span className="text-xs font-bold text-slate-900 dark:text-white block">{label}</span>
                <span className="text-[10px] text-slate-500 dark:text-slate-400">{hint}</span>
              </button>
            ))}
          </div>
        </div>

        {/* STEP 3 — Course, Module & Batch Selectors (Dynamic Module Hiding & 2-Way Filter) */}
        <div
          className={`grid grid-cols-1 ${
            [true, !isSingleModule, targetMode === "BATCH"].filter(Boolean).length === 3
              ? "sm:grid-cols-3"
              : [true, !isSingleModule, targetMode === "BATCH"].filter(Boolean).length === 2
              ? "sm:grid-cols-2"
              : ""
          } gap-3`}
        >
          {/* Select Course */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Select Course *
            </label>
            <select
              value={selectedCourseId}
              onChange={(e) => handleCourseChange(e.target.value ? Number(e.target.value) : "")}
              className="w-full border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-800 focus:outline-none focus:ring-1 focus:ring-primary"
              required
            >
              <option value="">-- Choose a course --</option>
              {availableCourses.map((c, idx) => (
                <option key={`course-${c.courseId ?? idx}-${idx}`} value={c.courseId}>
                  {c.courseName}
                </option>
              ))}
            </select>
          </div>

          {/* Module Box: DYNAMICALLY HIDDEN when course has only 1 module (Single Unified Course)! */}
          {!isSingleModule && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Module *
              </label>
              {modules.length > 0 ? (
                <select
                  value={moduleId}
                  onChange={(e) => setModuleId(e.target.value ? Number(e.target.value) : "")}
                  className="w-full border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-800 focus:outline-none focus:ring-1 focus:ring-primary"
                  required
                >
                  <option value="">-- Choose a module --</option>
                  {modules.map((m, idx) => (
                    <option key={`mod-${m.moduleId ?? idx}-${idx}`} value={m.moduleId}>
                      {m.moduleName}
                    </option>
                  ))}
                </select>
              ) : (
                <Input
                  placeholder="Enter Module ID (e.g. 1)"
                  type="number"
                  value={moduleId}
                  onChange={(e) => setModuleId(e.target.value ? Number(e.target.value) : "")}
                  required
                />
              )}
            </div>
          )}

          {/* Target Cohort / Batch with 2-Way Filter & Auto-selection */}
          {targetMode === "BATCH" && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Target Cohort / Batch *
            </label>
            {availableBatches.length > 0 ? (
              <select
                value={batchId}
                onChange={(e) => handleBatchChange(e.target.value ? Number(e.target.value) : "")}
                className="w-full border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-800 focus:outline-none focus:ring-1 focus:ring-primary"
                required
              >
                <option value="">-- Select a batch --</option>
                {availableBatches.map((b, idx) => (
                  <option key={`batch-${b.batchId ?? idx}-${idx}`} value={b.batchId}>
                    {b.batchName} ({b.status})
                  </option>
                ))}
              </select>
            ) : (
              <Input
                placeholder="Enter Batch ID (e.g. 1)"
                type="number"
                value={batchId}
                onChange={(e) => handleBatchChange(e.target.value ? Number(e.target.value) : "")}
                required
              />
            )}
          </div>
          )}
        </div>

        {/* STEP 3a-2 — Batches of the course (course-wide upload) */}
        {targetMode === "COURSE" && selectedCourseId && (
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Batches *</label>
              {courseBatches.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setSelectedBatchIds(allCourseBatchesSelected ? [] : courseBatches.map((b) => Number(b.batchId)))
                  }
                  className="text-[11px] font-semibold text-primary hover:underline cursor-pointer"
                >
                  {allCourseBatchesSelected ? "Clear all" : "Select all"}
                </button>
              )}
            </div>
            {courseBatches.length === 0 ? (
              <p className="text-[11px] text-slate-500 dark:text-slate-400 m-0">This course has no batches yet.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-40 overflow-y-auto">
                {courseBatches.map((b) => (
                  <label
                    key={`target-batch-${b.batchId}`}
                    className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-xs cursor-pointer transition-colors ${
                      selectedBatchIds.includes(Number(b.batchId))
                        ? "border-primary/60 bg-primary/5 text-slate-900 dark:text-white"
                        : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={selectedBatchIds.includes(Number(b.batchId))}
                      onChange={() => toggleTargetBatch(Number(b.batchId))}
                      className="w-3.5 h-3.5 rounded accent-primary"
                    />
                    <span className="truncate">
                      {b.batchName} <span className="text-slate-400">({b.status})</span>
                    </span>
                  </label>
                ))}
              </div>
            )}
          </div>
        )}

        {/* STEP 3a-3 — Which teams of those batches may see it */}
        {selectedCourseId && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Who Can See It *
            </label>
            <MaterialAudiencePicker availableTeams={courseTeams} value={audienceTeams} onChange={setAudienceTeams} />
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 m-0">
              Visible to: <strong>{formatAudience(audienceTeams)}</strong>
              {targetMode === "COURSE" && selectedBatchIds.length > 0
                ? ` in ${selectedBatchIds.length} batch${selectedBatchIds.length === 1 ? "" : "es"}`
                : ""}
              .
            </p>
          </div>
        )}

        {/* STEP 3b — Course Week. Optional: a standing reference that belongs to
            no particular week is filed without one and grouped separately for
            the student. */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Week
          </label>
          {courseWeekCount > 0 ? (
            <select
              value={weekNumber}
              onChange={(e) => setWeekNumber(e.target.value ? Number(e.target.value) : "")}
              disabled={!selectedCourseId}
              className="w-full border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-800 focus:outline-none focus:ring-1 focus:ring-primary disabled:opacity-60"
            >
              <option value="">{formatWeekLabel(null)}</option>
              {Array.from({ length: courseWeekCount }, (_, i) => i + 1).map((week) => (
                <option key={`week-${week}`} value={week}>
                  {formatWeekLabel(week)}
                </option>
              ))}
            </select>
          ) : (
            <Input
              type="number"
              min={1}
              max={MAX_WEEK_NUMBER}
              placeholder="Leave blank for General"
              value={weekNumber}
              onChange={(e) => setWeekNumber(e.target.value ? Number(e.target.value) : "")}
              disabled={!selectedCourseId}
            />
          )}
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 m-0">
            {selectedCourseId
              ? "Students open a week to see its materials, oldest first. Choose General for material that belongs to no particular week."
              : "Choose a course first."}
          </p>
        </div>

        {/* STEP 4 — Material Content & File-backed Multi-Upload Queue */}
        {materialType === "LINK" && (
          <>
            <Input
              label="Material Title *"
              placeholder="e.g. Week 3 Lecture Slides"
              value={singleTitle}
              onChange={(e) => setSingleTitle(e.target.value)}
              required
            />
            <Input
              label="External Resource URL *"
              placeholder="https://example.com/reference-guidelines"
              value={singleFileUrl}
              onChange={(e) => setSingleFileUrl(e.target.value)}
              leftIcon={<LinkIcon className="w-4 h-4 text-slate-400" />}
              required
            />
          </>
        )}

        {materialType === "TEXT" && (
          <>
            <Input
              label="Material Title *"
              placeholder="e.g. Summary of Key Concepts"
              value={singleTitle}
              onChange={(e) => setSingleTitle(e.target.value)}
              required
            />
            <div>
              <label
                htmlFor="material-text-content"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
              >
                Point-wise Summary *
              </label>
              <textarea
                id="material-text-content"
                value={singleTextContent}
                onChange={(e) => setSingleTextContent(e.target.value)}
                rows={7}
                placeholder={
                  "Key points:\n- First point\n- Second point\n\nMonitoring:\n1. Recheck at 4 weeks\n2. Annual bloods"
                }
                className="w-full border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-800 font-mono leading-relaxed focus:outline-none focus:ring-1 focus:ring-primary resize-y"
                required
              />
              <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 block">
                Lines starting with <code className="font-mono">-</code>, <code className="font-mono">*</code> or{" "}
                <code className="font-mono">1.</code> become bullets. Students download this as a PDF.
              </span>
            </div>
          </>
        )}

        {/* MULTI-FILE / BULK UPLOADER for PDF, DOCUMENT, IMAGE */}
        {materialType && isFileBackedType(materialType) && (
          <div className="space-y-3">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Select {MATERIAL_TYPE_LABELS[materialType]} File(s) *{" "}
              <span className="text-slate-400 dark:text-slate-500 font-normal">
                (You can select several files at once)
              </span>
            </label>

            {/* Dropzone with multiple attribute */}
            <div className="border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-xl p-4 text-center hover:border-primary hover:bg-primary/5 transition-all">
              <input
                type="file"
                id="material-multi-file-input"
                accept={accept}
                multiple
                onChange={(e) => {
                  handleFilesSelected(e.target.files);
                  e.target.value = "";
                }}
                className="hidden"
              />
              <label
                htmlFor="material-multi-file-input"
                className="cursor-pointer flex flex-col items-center"
              >
                <div className="w-10 h-10 rounded-full bg-primary/10 dark:bg-primary/20 text-primary dark:text-brand-400 flex items-center justify-center mb-2">
                  <PlusIcon className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-xs font-semibold text-primary dark:text-brand-400 hover:underline">
                    Click to select file(s)
                  </span>{" "}
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    or drop files here to upload several materials at once
                  </span>
                  <span className="text-[11px] text-slate-400 dark:text-slate-500 block mt-1">
                    Supports multiple selection • Max per file: {MAX_FILE_SIZE_MB}MB ({accept})
                  </span>
                </div>
              </label>
            </div>

            {/* Queue List / File Cards */}
            {queuedItems.length > 0 && (
              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                <div className="flex items-center justify-between text-xs font-bold text-slate-800 dark:text-slate-200 border-b border-slate-100 dark:border-slate-800 pb-1">
                  <span>Queued Materials ({queuedItems.length})</span>
                  <button
                    type="button"
                    onClick={() => setQueuedItems([])}
                    className="text-[11px] text-rose-600 dark:text-rose-400 hover:underline font-normal cursor-pointer"
                  >
                    Clear All
                  </button>
                </div>

                {queuedItems.map((item, index) => {
                  const TypeIcon = getMaterialTypeIcon(materialType);
                  return (
                    <div
                      key={item.id}
                      className="flex items-center gap-3 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/50"
                    >
                      <span className="text-xs font-mono font-bold text-slate-400 dark:text-slate-500 w-4 text-center">
                        {index + 1}
                      </span>
                      <div className="p-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 shrink-0">
                        <TypeIcon className="w-4 h-4" />
                      </div>
                      <div className="flex-1 min-w-0 grid grid-cols-1 sm:grid-cols-2 gap-2 items-center">
                        <Input
                          placeholder="Material Title"
                          value={item.title}
                          onChange={(e) => handleUpdateQueuedTitle(item.id, e.target.value)}
                          required
                          className="py-1 text-xs"
                        />
                        <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate" title={item.file?.name}>
                          {item.file?.name} ({( (item.file?.size || 0) / (1024 * 1024) ).toFixed(2)} MB)
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveQueuedItem(item.id)}
                        className="p-1.5 rounded-lg text-slate-400 dark:text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer shrink-0"
                        title="Remove file from queue"
                      >
                        <Trash2Icon className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Optional Description */}
        <div className="flex flex-col gap-1">
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Description / Syllabus Notes <span className="text-slate-400 dark:text-slate-500 font-normal">(Optional)</span>
          </label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Additional details for enrolled candidates..."
            className="w-full text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-primary"
          />
        </div>

        {/* Visibility */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
            Material Visibility
          </label>
          <button
            type="button"
            onClick={() => setVisibility((prev) => (prev === "VISIBLE" ? "HIDDEN" : "VISIBLE"))}
            aria-pressed={visibility === "VISIBLE"}
            className={`w-full flex items-center justify-between p-3 rounded-xl border text-left transition-all cursor-pointer ${
              visibility === "VISIBLE"
                ? "bg-primary/10 border-primary/30 ring-1 ring-primary/20 dark:bg-primary/20 dark:border-primary/40"
                : "bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700"
            }`}
          >
            <div className="flex items-center gap-3">
              <div
                className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors shrink-0 ${
                  visibility === "VISIBLE"
                    ? "bg-primary text-on-primary shadow-2xs"
                    : "bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400"
                }`}
              >
                {visibility === "VISIBLE" ? (
                  <EyeIcon className="w-4 h-4" />
                ) : (
                  <EyeOffIcon className="w-4 h-4" />
                )}
              </div>
              <div>
                <span className="text-xs font-bold text-slate-900 dark:text-white block leading-snug">
                  {visibility === "VISIBLE" ? "Visible to Students" : "Hidden from Students"}
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                  {visibility === "VISIBLE"
                    ? "Enrolled candidates can view and access this material"
                    : "Only administrators can view this material"}
                </span>
              </div>
            </div>

            <div
              className={`w-10 h-5.5 rounded-full p-0.5 transition-colors duration-200 ease-in-out shrink-0 ${
                visibility === "VISIBLE" ? "bg-primary" : "bg-slate-300 dark:bg-slate-700"
              }`}
            >
              <div
                className={`w-4.5 h-4.5 rounded-full bg-white shadow-xs transform transition-transform duration-200 ease-in-out ${
                  visibility === "VISIBLE" ? "translate-x-4.5" : "translate-x-0"
                }`}
              />
            </div>
          </button>
        </div>

        {/* Student Download Access */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
            Student Download Access
          </label>
          <button
            type="button"
            onClick={() => setAllowDownload((prev) => !prev)}
            aria-pressed={allowDownload}
            className={`w-full flex items-center justify-between p-3 rounded-xl border text-left transition-all cursor-pointer ${
              allowDownload
                ? "bg-primary/10 border-primary/30 ring-1 ring-primary/20 dark:bg-primary/20 dark:border-primary/40"
                : "bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700"
            }`}
          >
            <div className="flex items-center gap-3">
              <div
                className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors shrink-0 ${
                  allowDownload
                    ? "bg-primary text-on-primary shadow-2xs"
                    : "bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400"
                }`}
              >
                {allowDownload ? (
                  <DownloadIcon className="w-4 h-4" />
                ) : (
                  <LockIcon className="w-4 h-4" />
                )}
              </div>
              <div>
                <span className="text-xs font-bold text-slate-900 dark:text-white block leading-snug">
                  {allowDownload ? "Downloads Allowed" : "Downloads Blocked"}
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                  {allowDownload
                    ? "Candidates can save their own copy of this material"
                    : "Candidates can see the material listed but cannot download it"}
                </span>
              </div>
            </div>

            <div
              className={`w-10 h-5.5 rounded-full p-0.5 transition-colors duration-200 ease-in-out shrink-0 ${
                allowDownload ? "bg-primary" : "bg-slate-300 dark:bg-slate-700"
              }`}
            >
              <div
                className={`w-4.5 h-4.5 rounded-full bg-white shadow-xs transform transition-transform duration-200 ease-in-out ${
                  allowDownload ? "translate-x-4.5" : "translate-x-0"
                }`}
              />
            </div>
          </button>
        </div>

        {/* Optional Completion / Study Deadline */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Optional Completion / Study Deadline
          </label>
          <input
            type="datetime-local"
            value={deadlineAt}
            onChange={(e) => setDeadlineAt(e.target.value)}
            className="w-full border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-800 focus:outline-none focus:ring-1 focus:ring-primary"
          />
          <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 block">
            If a deadline is set, the material will automatically become invisible once expired.
          </span>
        </div>

        {/* Sticky Action Footer */}
        <div className="sticky bottom-0 bg-white dark:bg-slate-900 pt-3 pb-0.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2.5 z-10 shadow-xs">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isSubmitting}
            className="cursor-pointer"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            disabled={
              isSubmitting ||
              !category ||
              !materialType ||
              !selectedCourseId ||
              (!isSingleModule && !moduleId) ||
              !hasTarget
            }
            className="cursor-pointer"
          >
            {isSubmitting
              ? "Saving..."
              : queuedItems.length > 1
              ? `Upload ${queuedItems.length} Materials`
              : "Save Material"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
