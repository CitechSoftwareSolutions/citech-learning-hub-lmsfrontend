"use client";

import React, { useState, useEffect, useCallback } from "react";
import { CourseManagementHeader } from "@/components/courses/CourseManagementHeader";
import { CourseToolbar } from "@/components/courses/CourseToolbar";
import { CourseTable } from "@/components/courses/CourseTable";
import { CourseCardsMobile } from "@/components/courses/CourseCardsMobile";
import { CreateCourseModal } from "@/components/courses/CreateCourseModal";
import { EditCourseModal } from "@/components/courses/EditCourseModal";
import { CourseDetailDrawer } from "@/components/courses/CourseDetailDrawer";
import { DeleteCourseModal } from "@/components/courses/DeleteCourseModal";
import { CourseOfferModal } from "@/components/courses/CourseOfferModal";
import { currentCourseOffer } from "@/components/courses/courseOffer";
import { ToastContainer, ToastMessage } from "@/components/ui/Toast";
import { Button } from "@/components/ui/Button";
import { AlertCircleIcon, RefreshCwIcon } from "@/components/ui/Icons";
import { BulkActionBar } from "@/components/ui/BulkActionBar";
import { BulkResultModal } from "@/components/ui/BulkResultModal";
import { ConfirmationModal } from "@/components/ui/ConfirmationModal";
import { useBulkSelection } from "@/hooks/useBulkSelection";
import { runBulk, BulkItemOutcome } from "@/utils/bulkRun";
import {
  getCourses,
  createCourse,
  updateCourse,
  deleteCourse,
  uploadCourseCover,
  removeCourseCover,
  setCourseFeatured,
} from "@/services/course.service";
import { ApiError } from "@/services/api";
import {
  Course,
  CourseCoverChange,
  CourseFilters,
  CourseStatus,
  CreateCourseInput,
  UpdateCourseInput,
} from "@/types/course.types";

const COURSE_STATUS_OPTIONS = [
  { value: "ACTIVE", label: "Active" },
  { value: "DRAFT", label: "Draft" },
  { value: "INACTIVE", label: "Inactive" },
];

type PromotionFilter = "ALL" | "FEATURED" | "OFFER";

const PROMOTION_FILTERS: Array<{ value: PromotionFilter; label: string }> = [
  { value: "ALL", label: "All courses" },
  { value: "FEATURED", label: "★ Featured" },
  { value: "OFFER", label: "On offer" },
];

export default function AdminCoursesPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [allCourses, setAllCourses] = useState<Course[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCountsLoading, setIsCountsLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  // Filters State
  const [filters, setFilters] = useState<CourseFilters>({
    sortBy: "createdAt",
    sortOrder: "desc",
  });

  // Modal / Drawer States
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [detailDrawerCourse, setDetailDrawerCourse] = useState<Course | null>(null);
  const [deleteModalCourse, setDeleteModalCourse] = useState<Course | null>(null);
  const [offerCourse, setOfferCourse] = useState<Course | null>(null);
  const [featuringCourseId, setFeaturingCourseId] = useState<number | null>(null);

  // Featured / on-offer filter, applied to the loaded rows
  const [promotionFilter, setPromotionFilter] = useState<PromotionFilter>("ALL");
  const visibleCourses = courses.filter((c) => {
    if (promotionFilter === "FEATURED") return Boolean(c.isFeatured);
    if (promotionFilter === "OFFER") return currentCourseOffer(c) !== null;
    return true;
  });

  // Bulk selection + bulk action states (only rows on screen can be selected)
  const selection = useBulkSelection(visibleCourses.map((c) => c.courseId));
  const [isBulkBusy, setIsBulkBusy] = useState(false);
  const [bulkDeleteConfirmOpen, setBulkDeleteConfirmOpen] = useState(false);
  const [bulkOutcomes, setBulkOutcomes] = useState<BulkItemOutcome[] | null>(null);
  const [bulkResultVerb, setBulkResultVerb] = useState("deleted");

  // Toast Alerts
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const addToast = useCallback(
    (type: "success" | "error" | "info" | "warning", message: string, title?: string) => {
      const id = `${Date.now()}-${Math.random()}`;
      setToasts((prev) => [...prev, { id, type, title, message }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 5000);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Fetch Unfiltered Courses from API for complete summary counts
  const loadAllCourses = useCallback(async () => {
    setIsCountsLoading(true);
    try {
      const data = await getCourses({});
      setAllCourses(data);
    } catch {
      // Retain previous counts on transient error
    } finally {
      setIsCountsLoading(false);
    }
  }, []);

  // Fetch Filtered Courses from API for table display
  const loadCourses = useCallback(async () => {
    setIsLoading(true);
    setFetchError(null);
    try {
      const data = await getCourses(filters);
      setCourses(data);
    } catch (err: unknown) {
      setCourses([]);
      if (err instanceof ApiError && err.statusCode === 401) {
        setFetchError("Authentication is required to load course data.");
      } else if (err instanceof Error) {
        setFetchError(err.message);
      } else {
        setFetchError("Unable to communicate with the Course API. Please verify backend availability.");
      }
    } finally {
      setIsLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    let ignore = false;
    async function fetchCounts() {
      try {
        const data = await getCourses({});
        if (!ignore) {
          setAllCourses(data);
        }
      } catch {
        // Retain previous counts
      } finally {
        if (!ignore) {
          setIsCountsLoading(false);
        }
      }
    }
    fetchCounts();
    return () => {
      ignore = true;
    };
  }, []);

  useEffect(() => {
    let ignore = false;
    async function fetchList() {
      setIsLoading(true);
      setFetchError(null);
      try {
        const data = await getCourses(filters);
        if (!ignore) {
          setCourses(data);
        }
      } catch (err: unknown) {
        if (!ignore) {
          setCourses([]);
          if (err instanceof ApiError && err.statusCode === 401) {
            setFetchError("Authentication is required to load course data.");
          } else if (err instanceof Error) {
            setFetchError(err.message);
          } else {
            setFetchError("Unable to communicate with the Course API. Please verify backend availability.");
          }
        }
      } finally {
        if (!ignore) {
          setIsLoading(false);
        }
      }
    }
    fetchList();
    return () => {
      ignore = true;
    };
  }, [filters]);

  // Handlers
  // Applies a cover image change once the course itself is saved. The course is
  // already stored by then, so a failure is reported without undoing the save.
  // Resolves to the resulting cover key, or undefined when nothing changed.
  const applyCoverChange = async (
    courseId: number,
    cover: CourseCoverChange
  ): Promise<string | null | undefined> => {
    if (!cover.file && !cover.remove) return undefined;
    try {
      if (cover.file) {
        return (await uploadCourseCover(courseId, cover.file)).coverImageKey;
      }
      await removeCourseCover(courseId);
      return null;
    } catch (err) {
      const reason = err instanceof Error ? err.message : "Unknown error";
      addToast(
        "warning",
        `The course was saved, but the cover image could not be ${cover.file ? "uploaded" : "removed"}: ${reason}`,
        "Cover Image"
      );
      return undefined;
    }
  };

  const handleCreateCourse = async (input: CreateCourseInput, cover: CourseCoverChange): Promise<Course> => {
    const created = await createCourse(input);
    const coverImageKey = await applyCoverChange(created.courseId, cover);
    addToast("success", `"${created.courseName}" was created successfully.`, "Course Created");
    await Promise.all([loadCourses(), loadAllCourses()]);
    return coverImageKey === undefined ? created : { ...created, coverImageKey };
  };

  const handleUpdateCourse = async (courseId: number, input: UpdateCourseInput, cover: CourseCoverChange) => {
    const updated = await updateCourse(courseId, input);
    const coverImageKey = await applyCoverChange(courseId, cover);
    addToast("success", `"${updated.courseName}" has been updated.`, "Course Updated");
    const venueNotice = updated.venueNotification;
    if (venueNotice?.error) {
      addToast("warning", `The venue was saved, but ${venueNotice.error.toLowerCase()}.`, "Venue Changed");
    } else if (venueNotice?.notified) {
      addToast(
        "info",
        `${venueNotice.recipientCount} enrolled student${venueNotice.recipientCount === 1 ? " was" : "s were"} notified of the new venue.`,
        "Venue Changed"
      );
    } else if (venueNotice) {
      addToast("info", "The venue was updated. No students are enrolled yet, so no one was notified.", "Venue Changed");
    }
    // If details drawer is open for this course, update it
    if (detailDrawerCourse?.courseId === courseId) {
      setDetailDrawerCourse(coverImageKey === undefined ? updated : { ...updated, coverImageKey });
    }
    await Promise.all([loadCourses(), loadAllCourses()]);
  };

  const handleDeleteCourse = async (courseId: number) => {
    const target = courses.find((c) => c.courseId === courseId) || allCourses.find((c) => c.courseId === courseId);
    await deleteCourse(courseId);
    addToast(
      "success",
      `"${target?.courseName || `Course #${courseId}`}" was deleted successfully.`,
      "Course Deleted"
    );
    if (detailDrawerCourse?.courseId === courseId) {
      setDetailDrawerCourse(null);
    }
    await Promise.all([loadCourses(), loadAllCourses()]);
  };

  // Star button: flip the flag on screen at once, roll back if the API refuses
  const handleToggleFeatured = async (course: Course) => {
    const next = !course.isFeatured;
    const patch = (list: Course[]) =>
      list.map((c) => (c.courseId === course.courseId ? { ...c, isFeatured: next } : c));
    setFeaturingCourseId(course.courseId);
    setCourses(patch);
    setAllCourses(patch);
    try {
      await setCourseFeatured(course.courseId, next);
      addToast(
        "success",
        next
          ? `"${course.courseName}" is now highlighted on the MedInstitute website.`
          : `"${course.courseName}" is no longer featured.`,
        next ? "Course Featured" : "Feature Removed"
      );
    } catch (err) {
      const revert = (list: Course[]) =>
        list.map((c) => (c.courseId === course.courseId ? { ...c, isFeatured: course.isFeatured } : c));
      setCourses(revert);
      setAllCourses(revert);
      addToast("error", err instanceof Error ? err.message : "Could not update the featured flag.", "Featured");
    } finally {
      setFeaturingCourseId(null);
    }
  };

  // Resolves the selected ids back to the rows currently on screen, so a bulk
  // action can only ever target courses the admin can actually see.
  const selectedCourses = visibleCourses.filter((c) => selection.selectedIds.includes(c.courseId));

  const executeBulkDelete = async () => {
    setBulkDeleteConfirmOpen(false);
    setIsBulkBusy(true);
    try {
      const outcomes = await runBulk(
        selectedCourses.map((c) => ({ id: c.courseId, label: c.courseName })),
        (id) => deleteCourse(id)
      );

      // The API reports only counts ("1 batch(es)"). The batches are already
      // on the loaded course, so name them to make the blocker actionable.
      const enriched = outcomes.map((outcome) => {
        if (outcome.ok) return outcome;
        const course = selectedCourses.find((c) => c.courseId === outcome.id);
        const batches = course?.batches || [];
        if (batches.length === 0) return outcome;
        return {
          ...outcome,
          blockersLabel: `Assigned batches (${batches.length})`,
          blockers: batches.map((b) => ({
            label: b.batchName,
            meta: b.status,
          })),
        };
      });

      setBulkResultVerb("deleted");
      setBulkOutcomes(enriched);
      selection.clear();
      await Promise.all([loadCourses(), loadAllCourses()]);
    } finally {
      setIsBulkBusy(false);
    }
  };

  const handleBulkStatusChange = async (status: string) => {
    if (selectedCourses.length === 0) return;
    setIsBulkBusy(true);
    try {
      // Only `status` is sent. updateCourse is a partial PATCH, so omitting
      // description leaves the stored overview metadata untouched.
      const outcomes = await runBulk(
        selectedCourses.map((c) => ({ id: c.courseId, label: c.courseName })),
        (id) => updateCourse(id, { status: status as CourseStatus })
      );
      const failed = outcomes.filter((o) => !o.ok);
      if (failed.length === 0) {
        addToast(
          "success",
          `${outcomes.length} course${outcomes.length === 1 ? "" : "s"} set to ${status}.`,
          "Status Updated"
        );
      } else {
        setBulkResultVerb("updated");
        setBulkOutcomes(outcomes);
      }
      selection.clear();
      await Promise.all([loadCourses(), loadAllCourses()]);
    } finally {
      setIsBulkBusy(false);
    }
  };

  const isFiltering = Boolean(
    (filters.search && filters.search.trim().length > 0) ||
      promotionFilter !== "ALL" ||
      filters.status ||
      (filters.sortBy && filters.sortBy !== "createdAt") ||
      (filters.sortOrder && filters.sortOrder !== "desc")
  );

  // Summary counts represent the COMPLETE course collection and do not change with search/filters
  const counts = isCountsLoading && allCourses.length === 0
    ? null
    : {
        total: allCourses.length,
        active: allCourses.filter((c) => c.status === "ACTIVE").length,
        inactive: allCourses.filter((c) => c.status === "INACTIVE").length,
        draft: allCourses.filter((c) => c.status === "DRAFT").length,
      };

  return (
    <>
      <div className="space-y-6">
        {/* Course Management Header */}
        <CourseManagementHeader
          onCreateClick={() => setIsCreateModalOpen(true)}
          counts={counts}
        />

        {/* Toolbar: Search, Status, Sort */}
        <CourseToolbar
          filters={filters}
          onFilterChange={setFilters}
          onResetFilters={() => {
            setFilters({ sortBy: "createdAt", sortOrder: "desc" });
            setPromotionFilter("ALL");
          }}
        />

        {/* Promotion filter: featured courses / courses with a running or upcoming offer */}
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by promotion">
          {PROMOTION_FILTERS.map((option) => {
            const active = promotionFilter === option.value;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setPromotionFilter(option.value);
                  selection.clear();
                }}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                  active
                    ? "bg-primary text-on-primary border-primary"
                    : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-300"
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        {/* Bulk Action Bar — only visible while rows are selected */}
        <BulkActionBar
          selectedCount={selection.selectedCount}
          noun="course"
          onClearSelection={selection.clear}
          onDeleteClick={() => setBulkDeleteConfirmOpen(true)}
          statusOptions={COURSE_STATUS_OPTIONS}
          onStatusChange={handleBulkStatusChange}
          isBusy={isBulkBusy}
        />

        {/* API Error Notification */}
        {fetchError !== null && (
          <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-rose-900">
            <div className="flex items-center gap-2.5">
              <AlertCircleIcon className="w-5 h-5 text-rose-600 shrink-0" />
              <div>
                <span className="font-semibold block text-sm">We couldn’t load courses.</span>
                <span className="text-rose-700">{fetchError}</span>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={loadCourses}
              leftIcon={<RefreshCwIcon className="w-3.5 h-3.5" />}
              className="shrink-0 bg-white"
            >
              Retry
            </Button>
          </div>
        )}

        {/* Desktop Table View */}
        {fetchError === null && (
          <div className="hidden md:block">
            <CourseTable
              courses={visibleCourses}
              isLoading={isLoading}
              onViewDetails={(c) => setDetailDrawerCourse(c)}
              onEditClick={(c) => setEditingCourse(c)}
              onDeleteClick={(c) => setDeleteModalCourse(c)}
              onCreateClick={() => setIsCreateModalOpen(true)}
              isFiltering={isFiltering}
              onToggleFeatured={handleToggleFeatured}
              onManageOffer={(c) => setOfferCourse(c)}
              featuringCourseId={featuringCourseId}
              selectable
              isSelected={selection.isSelected}
              onToggleSelect={selection.toggleOne}
              onToggleSelectAll={selection.toggleAll}
              isAllSelected={selection.isAllSelected}
              isSomeSelected={selection.isSomeSelected}
            />
          </div>
        )}

        {/* Mobile Cards View */}
        {fetchError === null && (
          <CourseCardsMobile
            courses={visibleCourses}
            onViewDetails={(c) => setDetailDrawerCourse(c)}
            onEditClick={(c) => setEditingCourse(c)}
            onDeleteClick={(c) => setDeleteModalCourse(c)}
            onToggleFeatured={handleToggleFeatured}
            onManageOffer={(c) => setOfferCourse(c)}
            featuringCourseId={featuringCourseId}
            selectable
            isSelected={selection.isSelected}
            onToggleSelect={selection.toggleOne}
          />
        )}
      </div>

      {/* Modals & Drawers */}
      <CreateCourseModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSubmit={handleCreateCourse}
      />

      <EditCourseModal
        isOpen={Boolean(editingCourse)}
        onClose={() => setEditingCourse(null)}
        course={editingCourse}
        onSubmit={handleUpdateCourse}
      />

      <CourseDetailDrawer
        isOpen={Boolean(detailDrawerCourse)}
        onClose={() => setDetailDrawerCourse(null)}
        course={detailDrawerCourse}
        onEditClick={(c) => {
          setDetailDrawerCourse(null);
          setEditingCourse(c);
        }}
        onDeleteClick={(c) => {
          setDetailDrawerCourse(null);
          setDeleteModalCourse(c);
        }}
        onCourseUpdated={loadCourses}
      />

      <CourseOfferModal
        key={offerCourse?.courseId ?? "none"}
        isOpen={Boolean(offerCourse)}
        course={offerCourse}
        onClose={() => setOfferCourse(null)}
        onChanged={() => {
          loadCourses();
          loadAllCourses();
        }}
        onNotify={addToast}
      />

      <DeleteCourseModal
        isOpen={Boolean(deleteModalCourse)}
        onClose={() => setDeleteModalCourse(null)}
        course={deleteModalCourse}
        onDelete={handleDeleteCourse}
      />

      {/* Bulk Delete Confirmation */}
      <ConfirmationModal
        isOpen={bulkDeleteConfirmOpen}
        onClose={() => setBulkDeleteConfirmOpen(false)}
        onConfirm={executeBulkDelete}
        title={`Delete ${selection.selectedCount} course${selection.selectedCount === 1 ? "" : "s"}?`}
        message="This permanently removes the selected courses. Any course that still has batches, modules, question bank items, payment plans or lecturer assignments will be skipped and reported."
        confirmText={`Yes, Delete (${selection.selectedCount})`}
        variant="danger"
        isLoading={isBulkBusy}
      />

      {/* Per-item Bulk Outcome Summary */}
      <BulkResultModal
        isOpen={bulkOutcomes !== null}
        onClose={() => setBulkOutcomes(null)}
        title="Bulk Action Results"
        verb={bulkResultVerb}
        outcomes={bulkOutcomes || []}
      />

      {/* Toast Feedback */}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}
