"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { LearningLoader } from "@/components/common/LearningLoader";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { AlertCircleIcon, RefreshCwIcon, SearchIcon } from "@/components/ui/Icons";
import { CATEGORY_PILL_STYLES, ALL_PILL_STYLE } from "@/components/materials/materialDisplay";
import { formatWeekLabel } from "@/types/material.types";
import { getCourseCoverUrl } from "@/utils/course";
import { CourseCoverImage } from "@/components/courses/CourseCoverImage";
import { ProtectedMaterialViewer } from "@/components/materials/ProtectedMaterialViewer";
import {
  FileText,
  FileType,
  Image as ImageIcon,
  Link as LinkIcon,
  StickyNote,
  Download,
  Eye,
  Lock,
  BookOpen,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import {
  getMyMaterials,
  markMaterialOpened,
  openMaterial,
} from "@/services/studentMaterial.service";
import {
  StudentMaterial,
  StudentMaterialCourse,
  StudentMaterialWeek,
  StudentMaterialCategory,
  StudentMaterialType,
  StudentMaterialPagination,
  StudentMaterialsResult,
  STUDENT_MATERIAL_CATEGORIES,
  STUDENT_MATERIAL_CATEGORY_LABELS,
  STUDENT_MATERIAL_TYPE_LABELS,
} from "@/types/studentMaterial.types";

const TYPE_ICONS: Record<StudentMaterialType, React.ElementType> = {
  PDF: FileText,
  DOCUMENT: FileType,
  IMAGE: ImageIcon,
  LINK: LinkIcon,
  TEXT: StickyNote,
};

const PAGE_SIZE = 50;

/** A selected week: a number, "none" for unfiled materials, or "" for all. */
type WeekSelection = number | "none" | "";

function formatBytes(bytes: number | null): string {
  if (!bytes || bytes <= 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Course materials a student can open.
 *
 * Two steps, because a student thinks in courses before anything else: pick a
 * course, then work through it week by week. Within a week the materials run
 * oldest first, the order they were taught in, which the server settles.
 */
export default function StudentMaterialsPage() {
  const [materials, setMaterials] = useState<StudentMaterial[]>([]);
  const [courses, setCourses] = useState<StudentMaterialCourse[]>([]);
  const [weeks, setWeeks] = useState<StudentMaterialWeek[]>([]);
  const [pagination, setPagination] = useState<StudentMaterialPagination>({
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 1,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [courseId, setCourseId] = useState<number | "">("");
  const [week, setWeek] = useState<WeekSelection>("");
  const [category, setCategory] = useState<StudentMaterialCategory | "">("");
  const [page, setPage] = useState(1);

  // Reading a TEXT material inline rather than downloading it.
  const [openTextId, setOpenTextId] = useState<number | null>(null);
  // Which material is being opened, and why the last attempt failed.
  const [openingId, setOpeningId] = useState<number | null>(null);
  const [openError, setOpenError] = useState<string | null>(null);

  // No course chosen yet: the page is a course picker and nothing else.
  const isCoursePicker = courseId === "";

  const buildFilters = useCallback(
    () => ({
      page,
      limit: PAGE_SIZE,
      search: search.trim() || undefined,
      courseId: courseId === "" ? undefined : Number(courseId),
      weekNumber: week === "" ? undefined : week,
      category: category === "" ? undefined : category,
    }),
    [page, search, courseId, week, category]
  );

  const applyResult = useCallback((result: StudentMaterialsResult) => {
    setMaterials(result.materials);
    setCourses(result.courses);
    setWeeks(result.weeks);
    setPagination(result.pagination);
  }, []);

  const load = useCallback(async () => {
    setIsLoading(true);
    setFetchError(null);
    try {
      applyResult(await getMyMaterials(buildFilters()));
    } catch (error: unknown) {
      setMaterials([]);
      setFetchError(
        error instanceof Error ? error.message : "Unable to load your course materials."
      );
    } finally {
      setIsLoading(false);
    }
  }, [buildFilters, applyResult]);

  useEffect(() => {
    let ignore = false;

    async function run() {
      setIsLoading(true);
      try {
        const result = await getMyMaterials(buildFilters());
        if (ignore) return;
        applyResult(result);
        setFetchError(null);
      } catch (error: unknown) {
        if (ignore) return;
        setMaterials([]);
        setFetchError(
          error instanceof Error ? error.message : "Unable to load your course materials."
        );
      } finally {
        if (!ignore) setIsLoading(false);
      }
    }

    const timer = setTimeout(run, search ? 300 : 0);
    return () => {
      ignore = true;
      clearTimeout(timer);
    };
  }, [buildFilters, applyResult, search]);

  const selectedCourse = courses.find((c) => Number(c.courseId) === Number(courseId));

  // The weeks screen: every week of the course in order (empty ones included,
  // so the course's shape is clear), then General for unfiled materials.
  const weekCards = useMemo(() => {
    const counts = new Map(weeks.map((w) => [w.weekNumber, w.count]));
    const courseLength = Number(selectedCourse?.durationWeeks) || 0;
    const lastFiledWeek = Math.max(0, ...weeks.map((w) => w.weekNumber ?? 0));
    const total = Math.max(courseLength, lastFiledWeek);

    const cards: { key: WeekSelection; weekNumber: number | null; count: number }[] = [];
    for (let n = 1; n <= total; n++) {
      cards.push({ key: n, weekNumber: n, count: counts.get(n) ?? 0 });
    }
    const general = counts.get(null) ?? 0;
    if (general > 0) cards.push({ key: "none", weekNumber: null, count: general });
    return cards;
  }, [weeks, selectedCourse]);

  // Inside a course, either the weeks screen or one week's materials
  const isWeekList = !isCoursePicker && week === "";

  const openCourse = (nextCourseId: number) => {
    setCourseId(nextCourseId);
    // Each course has its own weeks and its own shelf of materials.
    setWeek("");
    setCategory("");
    setSearch("");
    setPage(1);
  };

  const backToCourses = () => {
    setCourseId("");
    setWeek("");
    setCategory("");
    setSearch("");
    setPage(1);
  };

  const selectWeek = (next: WeekSelection) => {
    setWeek(next);
    setPage(1);
  };

  // Opening a material records it, so the student can see what they have read.
  const recordOpen = (material: StudentMaterial) => {
    if (material.isCompleted) return;
    setMaterials((prev) =>
      prev.map((m) => (m.materialId === material.materialId ? { ...m, isCompleted: true } : m))
    );
    markMaterialOpened(material.materialId).catch(() => {
      // Reading is not worth interrupting; the next load corrects this.
    });
  };

  // The download endpoint needs the login token, which a plain link cannot
  // send, so the signed URL is fetched first and then navigated to.
  const [viewing, setViewing] = useState<StudentMaterial | null>(null);
  const openViewer = (material: StudentMaterial) => {
    setViewing(material);
    recordOpen(material);
  };

  const handleOpen = async (material: StudentMaterial) => {
    if (!material.downloadPath) return;
    setOpeningId(material.materialId);
    setOpenError(null);

    const failure = await openMaterial(material.downloadPath);
    setOpeningId(null);

    if (failure) {
      setOpenError(failure);
      return;
    }
    recordOpen(material);
  };

  const hasSearchOrCategory = search.trim().length > 0 || category !== "";

  const renderMaterialCard = (material: StudentMaterial) => {
    const Icon = TYPE_ICONS[material.materialType] || FileText;
    const isText = material.materialType === "TEXT";
    const isLink = material.materialType === "LINK";
    const size = formatBytes(material.fileSizeBytes);
    // The server sends no content at all for a locked material, whatever its
    // format, so the card shows one unmistakable locked state instead of a
    // button that would do nothing.
    const isLocked = material.isPaymentLocked;

    return (
      <article
        key={material.materialId}
        className={`rounded-xl border shadow-2xs p-4 flex flex-col gap-2.5 transition-colors ${
          isLocked
            ? "bg-slate-50 dark:bg-slate-900/60 border-amber-200/70 dark:border-amber-900/50"
            : "bg-white dark:bg-slate-900 border-slate-200/90 dark:border-slate-800"
        }`}
      >
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0">
            <Icon className="w-4 h-4 text-slate-500 dark:text-slate-400" />
          </div>

          <div className="min-w-0 flex-1">
            <h4 className="text-xs font-bold text-slate-900 dark:text-white m-0 truncate">
              {material.title}
            </h4>
            {material.description && (
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 m-0 line-clamp-2">
                {material.description}
              </p>
            )}
            <div className="flex items-center gap-1.5 flex-wrap mt-1.5">
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 uppercase">
                {STUDENT_MATERIAL_TYPE_LABELS[material.materialType]}
              </span>
              <span className="text-[10px] text-slate-400">
                {STUDENT_MATERIAL_CATEGORY_LABELS[material.category]}
              </span>
              {size && <span className="text-[10px] text-slate-400">{size}</span>}
              {material.isCompleted && (
                <span className="text-[10px] font-semibold text-brand-600 dark:text-brand-400">
                  Opened
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Inline body for typed notes */}
        {!isLocked && isText && openTextId === material.materialId && material.textContent && (
          <p className="text-[11px] text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap bg-slate-50 dark:bg-slate-800/60 rounded-lg p-3 m-0">
            {material.textContent}
          </p>
        )}

        <div className="flex items-center gap-2">
          {isLocked && (
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 rounded-lg px-2.5 py-1.5">
              <Lock className="w-3.5 h-3.5 shrink-0" />
              Locked — settle your installment to unlock
            </span>
          )}

          {!isLocked && isText && material.textContent && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setOpenTextId(openTextId === material.materialId ? null : material.materialId);
                recordOpen(material);
              }}
            >
              {openTextId === material.materialId ? "Hide note" : "Read note"}
            </Button>
          )}

          {!isLocked && isLink && material.externalUrl && (
            <a
              href={material.externalUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => recordOpen(material)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              <LinkIcon className="w-3.5 h-3.5" />
              Open link
            </a>
          )}

          {!isLocked && material.viewPath && (material.materialType === "PDF" || material.materialType === "IMAGE") && (
            <button
              type="button"
              onClick={() => openViewer(material)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-on-primary text-[11px] font-bold hover:opacity-90 transition-opacity cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              View
            </button>
          )}

          {!isLocked && material.downloadPath && (
            <button
              type="button"
              onClick={() => handleOpen(material)}
              disabled={openingId === material.materialId}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors disabled:opacity-60 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              {openingId === material.materialId ? "Opening..." : "Download"}
            </button>
          )}

          {!isLocked && !material.allowDownload && !isText && !isLink && (
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-400 dark:text-slate-500">
              <Lock className="w-3.5 h-3.5" />
              {material.viewPath ? "View only" : "Download disabled"}
            </span>
          )}
        </div>
      </article>
    );
  };

  return (
    <div className="w-full space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200/80 dark:border-slate-800">
        <div>
          {!isCoursePicker && (
            <button
              type="button"
              onClick={() => {
                if (isWeekList) {
                  backToCourses();
                } else {
                  selectWeek("");
                  setSearch("");
                  setCategory("");
                }
              }}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition-colors mb-2 cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              {isWeekList ? "All courses" : "All weeks"}
            </button>
          )}
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-primary text-on-primary rounded-xl shadow-xs">
              <FileText className="w-5 h-5" />
            </div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
              {isCoursePicker
                ? "Course Materials"
                : isWeekList
                  ? selectedCourse?.courseName || "Course Materials"
                  : formatWeekLabel(week === "none" ? null : Number(week))}
            </h1>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-2xl leading-relaxed">
            {isCoursePicker
              ? "Choose a course to see the notes, summaries and guidelines shared for it."
              : isWeekList
                ? "Choose a week to see its materials."
                : `${selectedCourse?.courseName ?? "Course"} · materials in the order they were shared.`}
          </p>

          {!isCoursePicker && !isWeekList && pagination.total > 0 && (
            <div className="flex items-center gap-2 mt-3 flex-wrap">
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                Total: {pagination.total}
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto shrink-0">
          <Button
            variant="outline"
            size="sm"
            onClick={load}
            disabled={isLoading}
            leftIcon={<RefreshCwIcon className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />}
            className="shadow-xs cursor-pointer"
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* Error */}
      {fetchError !== null && (
        <div className="p-4 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-rose-900 dark:text-rose-200">
          <div className="flex items-center gap-2.5">
            <AlertCircleIcon className="w-5 h-5 text-rose-600 shrink-0" />
            <div>
              <span className="font-semibold block text-sm">
                We couldn&rsquo;t load your materials.
              </span>
              <span className="text-rose-700 dark:text-rose-300">{fetchError}</span>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={load}
            leftIcon={<RefreshCwIcon className="w-3.5 h-3.5" />}
            className="shrink-0 bg-white dark:bg-slate-900"
          >
            Retry
          </Button>
        </div>
      )}

      {/* A material that would not open. Kept out of the list error, which is
          about loading the page rather than one file. */}
      {openError !== null && (
        <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-xl flex items-center justify-between gap-3 text-xs text-rose-900 dark:text-rose-200">
          <span className="flex items-center gap-2">
            <AlertCircleIcon className="w-4 h-4 text-rose-600 shrink-0" />
            {openError}
          </span>
          <button
            type="button"
            onClick={() => setOpenError(null)}
            className="text-[11px] font-semibold underline shrink-0 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Loading */}
      {isLoading && fetchError === null && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs p-14 flex items-center justify-center">
          <LearningLoader size={52} speed={2.2} text="Loading Course Materials..." />
        </div>
      )}

      {/* ----------------------------------------------------------------- */}
      {/* Step 1: pick a course                                             */}
      {/* ----------------------------------------------------------------- */}
      {!isLoading && fetchError === null && isCoursePicker && (
        <>
          {courses.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs p-14 text-center flex flex-col items-center justify-center">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mb-3">
                <BookOpen className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-bold text-slate-800 dark:text-white">No courses yet</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mt-1 leading-relaxed">
                Materials for the courses you are enrolled in will appear here.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {courses.map((course) => (
                <button
                  key={course.courseId}
                  type="button"
                  onClick={() => openCourse(course.courseId)}
                  className="text-left bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-2xs p-4 flex items-start gap-3 hover:border-primary/60 hover:shadow-sm transition-all cursor-pointer"
                >
                  {course.coverImageKey ? (
                    <CourseCoverImage
                      src={getCourseCoverUrl(course.courseId, course.coverImageKey)}
                      compact
                      className="w-16 h-10 rounded-lg border border-slate-200 dark:border-slate-700 shrink-0"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary dark:text-brand-400 flex items-center justify-center shrink-0">
                      <BookOpen className="w-5 h-5" />
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white m-0 truncate">
                      {course.courseName}
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 m-0">
                      {course.materialCount}{" "}
                      {course.materialCount === 1 ? "material" : "materials"}
                      {course.durationWeeks ? ` · ${course.durationWeeks} weeks` : ""}
                    </p>
                    <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5 m-0 truncate">
                      {course.batches.map((b) => b.batchName).join(", ")}
                    </p>
                  </div>

                  <ChevronRight className="w-4 h-4 text-slate-300 dark:text-slate-600 shrink-0 mt-1" />
                </button>
              ))}
            </div>
          )}
        </>
      )}

      {/* ----------------------------------------------------------------- */}
      {/* Step 2: inside a course — pick a week                             */}
      {/* ----------------------------------------------------------------- */}
      {!isLoading && fetchError === null && isWeekList && (
        <>
          {weekCards.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs p-14 text-center flex flex-col items-center justify-center">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mb-3">
                <BookOpen className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-bold text-slate-800 dark:text-white">No materials shared yet</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mt-1 leading-relaxed">
                Materials your course administrators share will appear here, week by week.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {weekCards.map((card) => {
                const isEmpty = card.count === 0;
                return (
                  <button
                    key={String(card.key)}
                    type="button"
                    onClick={() => !isEmpty && selectWeek(card.key)}
                    disabled={isEmpty}
                    className={`text-left rounded-xl border p-4 flex flex-col gap-1 transition-all ${
                      isEmpty
                        ? "bg-slate-50 dark:bg-slate-900/40 border-slate-200/70 dark:border-slate-800 cursor-default"
                        : "bg-white dark:bg-slate-900 border-slate-200/90 dark:border-slate-800 shadow-2xs hover:border-primary/60 hover:shadow-sm cursor-pointer"
                    }`}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span
                        className={`text-sm font-bold ${
                          isEmpty ? "text-slate-400 dark:text-slate-600" : "text-slate-900 dark:text-white"
                        }`}
                      >
                        {formatWeekLabel(card.weekNumber)}
                      </span>
                      {!isEmpty && <ChevronRight className="w-4 h-4 text-slate-300 dark:text-slate-600 shrink-0" />}
                    </span>
                    <span className={`text-[11px] ${isEmpty ? "text-slate-400 dark:text-slate-600" : "text-slate-500 dark:text-slate-400"}`}>
                      {isEmpty
                        ? "No materials yet"
                        : `${card.count} ${card.count === 1 ? "material" : "materials"}`}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* ----------------------------------------------------------------- */}
      {/* Step 3: one week — its materials, oldest first                    */}
      {/* ----------------------------------------------------------------- */}
      {!isLoading && fetchError === null && !isCoursePicker && !isWeekList && (
        <>
          {/* Search and category. The category pills are the administrator's:
              same values, same order, same colours. */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-2xs p-4 flex flex-col gap-3">
            <Input
              placeholder="Search this week's materials..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              leftIcon={<SearchIcon className="w-4 h-4 text-slate-400" />}
            />

            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => {
                  setCategory("");
                  setPage(1);
                }}
                aria-pressed={category === ""}
                className={`px-2.5 py-1 rounded-lg text-[11px] transition-colors cursor-pointer ${
                  category === "" ? ALL_PILL_STYLE.active : ALL_PILL_STYLE.inactive
                }`}
              >
                All Categories
              </button>

              {STUDENT_MATERIAL_CATEGORIES.map((value) => {
                const isSelected = category === value;
                const style = CATEGORY_PILL_STYLES[value];
                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => {
                      setCategory(isSelected ? "" : value);
                      setPage(1);
                    }}
                    aria-pressed={isSelected}
                    className={`px-2.5 py-1 rounded-lg text-[11px] transition-colors cursor-pointer ${
                      isSelected ? style.active : style.inactive
                    }`}
                  >
                    {STUDENT_MATERIAL_CATEGORY_LABELS[value]}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Empty */}
          {materials.length === 0 && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs p-14 text-center flex flex-col items-center justify-center">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mb-3">
                <BookOpen className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-bold text-slate-800 dark:text-white">
                {hasSearchOrCategory ? "No matching materials" : "Nothing in this week yet"}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mt-1 leading-relaxed">
                {hasSearchOrCategory
                  ? "Clear the search or category to see everything in this week."
                  : "Go back to the weeks to choose another one."}
              </p>
            </div>
          )}

          {/* This week's materials: the server orders them oldest first, so the
              number is the order they were shared in. */}
          {materials.length > 0 && (
            <ol className="flex flex-col gap-2.5 m-0 p-0 list-none">
              {materials.map((material, idx) => (
                <li key={material.materialId} className="flex items-start gap-3">
                  <span className="w-6 h-6 mt-3 rounded-full bg-primary/10 text-primary text-[11px] font-bold flex items-center justify-center shrink-0">
                    {(pagination.page - 1) * pagination.limit + idx + 1}
                  </span>
                  <div className="flex-1 min-w-0">{renderMaterialCard(material)}</div>
                </li>
              ))}
            </ol>
          )}

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Page {pagination.page} of {pagination.totalPages} · {pagination.total} total
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1 || isLoading}
                  onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= pagination.totalPages || isLoading}
                  onClick={() => setPage((prev) => prev + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </>
      )}
      {viewing?.viewPath && (
        <ProtectedMaterialViewer
          viewPath={viewing.viewPath}
          title={viewing.title}
          kind={viewing.materialType === "IMAGE" ? "IMAGE" : "PDF"}
          onClose={() => setViewing(null)}
        />
      )}
    </div>
  );
}
