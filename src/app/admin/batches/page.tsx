"use client";

import React, { useState, useEffect, useCallback } from "react";
import { BatchManagementHeader } from "../../../components/batches/BatchManagementHeader";
import { BatchToolbar } from "../../../components/batches/BatchToolbar";
import { BatchTable } from "../../../components/batches/BatchTable";
import { BatchCardsMobile } from "../../../components/batches/BatchCardsMobile";
import { CreateBatchModal } from "../../../components/batches/CreateBatchModal";
import { BatchDetailDrawer } from "../../../components/batches/BatchDetailDrawer";
import { AssignStudentModal } from "../../../components/batches/AssignStudentModal";
import { EditBatchModal } from "../../../components/batches/EditBatchModal";
import { DeleteBatchModal } from "../../../components/batches/DeleteBatchModal";
import { RecordPaymentModal } from "../../../components/payments/RecordPaymentModal";
import { ToastContainer, ToastMessage } from "../../../components/ui/Toast";
import { Button } from "../../../components/ui/Button";
import { AlertCircleIcon, RefreshCwIcon } from "../../../components/ui/Icons";
import { BulkActionBar } from "../../../components/ui/BulkActionBar";
import { BulkResultModal } from "../../../components/ui/BulkResultModal";
import { ConfirmationModal } from "../../../components/ui/ConfirmationModal";
import { useBulkSelection } from "../../../hooks/useBulkSelection";
import { runBulk, BulkItemOutcome } from "../../../utils/bulkRun";
import {
  getBatches,
  getCourses,
  createBatch,
  assignStudentToBatch,
  deleteBatch,
} from "../../../services/batch.service";
import { ApiError } from "../../../services/api";
import {
  Batch,
  BatchFilters,
  CourseSummary,
  CreateBatchInput,
  AssignStudentInput,
} from "../../../types/batch.types";

export default function BatchManagementPage() {
  const [batches, setBatches] = useState<Batch[]>([]);
  const [courses, setCourses] = useState<CourseSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  // Filters State
  const [filters, setFilters] = useState<BatchFilters>({
    sortBy: "createdAt",
    sortOrder: "desc",
  });

  // Modal / Drawer States
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [detailDrawerBatch, setDetailDrawerBatch] = useState<Batch | null>(null);
  const [assignModalBatch, setAssignModalBatch] = useState<Batch | null>(null);
  // Just added a student: offer to record what they paid
  const [recordFor, setRecordFor] = useState<number | null>(null);
  const [studentsVersion, setStudentsVersion] = useState(0);
  const [editModalBatch, setEditModalBatch] = useState<Batch | null>(null);
  const [deleteModalBatch, setDeleteModalBatch] = useState<Batch | null>(null);

  // Bulk selection + bulk action states.
  // Batches have no update endpoint, so only bulk delete is offered here.
  const selection = useBulkSelection(batches.map((b) => b.batchId));
  const [isBulkBusy, setIsBulkBusy] = useState(false);
  const [bulkDeleteConfirmOpen, setBulkDeleteConfirmOpen] = useState(false);
  const [bulkOutcomes, setBulkOutcomes] = useState<BulkItemOutcome[] | null>(null);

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

  // Fetch Courses once
  useEffect(() => {
    let isMounted = true;
    async function loadAuxData() {
      try {
        const cList = await getCourses();
        if (isMounted) {
          setCourses(cList);
        }
      } catch {
        // Handled silently for auxiliary filter dropdown
      }
    }
    loadAuxData();
    return () => {
      isMounted = false;
    };
  }, []);

  // Fetch Batches from API
  const loadBatches = useCallback(async () => {
    setIsLoading(true);
    setFetchError(null);
    try {
      const data = await getBatches(filters);
      setBatches(data);
    } catch (err: unknown) {
      setBatches([]);
      if (err instanceof ApiError && err.statusCode === 401) {
        setFetchError("Authentication is required to load batch data.");
      } else if (err instanceof Error) {
        setFetchError(err.message);
      } else {
        setFetchError("Unable to communicate with the Batch API. Please verify backend availability.");
      }
    } finally {
      setIsLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    let ignore = false;
    async function fetchList() {
      setIsLoading(true);
      setFetchError(null);
      try {
        const data = await getBatches(filters);
        if (!ignore) {
          setBatches(data);
        }
      } catch (err: unknown) {
        if (!ignore) {
          setBatches([]);
          if (err instanceof ApiError && err.statusCode === 401) {
            setFetchError("Authentication is required to load batch data.");
          } else if (err instanceof Error) {
            setFetchError(err.message);
          } else {
            setFetchError("Unable to communicate with the Batch API. Please verify backend availability.");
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
  async function handleCreateBatch(input: CreateBatchInput) {
    const newBatch = await createBatch(input);
    addToast("success", `Batch "${newBatch.batchName}" created successfully!`, "Batch Created");
    loadBatches();
  }

  async function handleAssignStudent(batchId: number, input: AssignStudentInput) {
    const enrollment = await assignStudentToBatch(batchId, input);
    addToast("success", `Student ${input.studentCode} has been enrolled in the batch.`, "Student Assigned");
    if (enrollment?.enrollmentId) setRecordFor(enrollment.enrollmentId);
    setStudentsVersion((v) => v + 1);
    loadBatches();
  }

  async function handleDeleteBatch(batchId: number) {
    await deleteBatch(batchId);
    addToast("success", "Training batch deleted successfully.", "Batch Deleted");
    loadBatches();
  }

  // Resolves selected ids back to rows currently on screen, so a bulk delete
  // can only ever target batches the admin can actually see.
  const selectedBatches = batches.filter((b) => selection.selectedIds.includes(b.batchId));

  const executeBulkDelete = async () => {
    setBulkDeleteConfirmOpen(false);
    setIsBulkBusy(true);
    try {
      const outcomes = await runBulk(
        selectedBatches.map((b) => ({ id: b.batchId, label: b.batchName })),
        (id) => deleteBatch(id)
      );
      setBulkOutcomes(outcomes);
      selection.clear();
      loadBatches();
    } finally {
      setIsBulkBusy(false);
    }
  };

  const isFiltering = Boolean(
    filters.search ||
      filters.courseId ||
      filters.batchType ||
      filters.status ||
      filters.accessStatus ||
      filters.minCapacity ||
      filters.maxCapacity ||
      filters.startDateFrom ||
      filters.startDateTo
  );

  return (
    <>
      <div className="flex flex-col gap-6">
        {/* Header with Title, Batch Count, and Create Action */}
        <BatchManagementHeader
          onCreateClick={() => setIsCreateModalOpen(true)}
          totalBatches={fetchError === null && !isLoading ? batches.length : null}
        />

        {/* Filter and Search Toolbar */}
        <BatchToolbar
          filters={filters}
          onFilterChange={setFilters}
          onResetFilters={() => setFilters({ sortBy: "createdAt", sortOrder: "desc" })}
          courses={courses}
        />

        {/* Bulk Action Bar — only visible while rows are selected.
            No status options: batches have no update endpoint. */}
        <BulkActionBar
          selectedCount={selection.selectedCount}
          noun="batch"
          nounPlural="batches"
          onClearSelection={selection.clear}
          onDeleteClick={() => setBulkDeleteConfirmOpen(true)}
          isBusy={isBulkBusy}
        />

        {/* API Error Notification */}
        {fetchError !== null && (
          <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-rose-900">
            <div className="flex items-center gap-2.5">
              <AlertCircleIcon className="w-5 h-5 text-rose-600 shrink-0" />
              <div>
                <span className="font-semibold block text-sm">Batch API Status</span>
                <span className="text-rose-700">{fetchError}</span>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={loadBatches}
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
            <BatchTable
              batches={batches}
              isLoading={isLoading}
              onViewDetails={(b) => setDetailDrawerBatch(b)}
              onAssignStudent={(b) => setAssignModalBatch(b)}
              onEditClick={(b) => setEditModalBatch(b)}
              onDeleteClick={(b) => setDeleteModalBatch(b)}
              onCreateClick={() => setIsCreateModalOpen(true)}
              isFiltering={isFiltering}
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
          <BatchCardsMobile
            batches={batches}
            onViewDetails={(b) => setDetailDrawerBatch(b)}
            onAssignStudent={(b) => setAssignModalBatch(b)}
              onEditClick={(b) => setEditModalBatch(b)}
            onDeleteClick={(b) => setDeleteModalBatch(b)}
            selectable
            isSelected={selection.isSelected}
            onToggleSelect={selection.toggleOne}
          />
        )}
      </div>

      {/* Modals & Drawers */}
      <CreateBatchModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSubmit={handleCreateBatch}
        courses={courses}
      />

      <BatchDetailDrawer
        isOpen={Boolean(detailDrawerBatch)}
        onClose={() => setDetailDrawerBatch(null)}
        batch={detailDrawerBatch}
        onAssignClick={(b) => setAssignModalBatch(b)}
        onDeleteClick={(b) => setDeleteModalBatch(b)}
        onBatchUpdated={(b) => {
          setDetailDrawerBatch(b);
          setBatches((prev) => prev.map((x) => (x.batchId === b.batchId ? b : x)));
        }}
        studentsVersion={studentsVersion}
        onStudentsChanged={loadBatches}
        onToast={addToast}
      />

      <EditBatchModal
        batch={editModalBatch}
        onClose={() => setEditModalBatch(null)}
        onSaved={() => {
          setEditModalBatch(null);
          addToast("success", "Batch details saved", "Batch updated");
          loadBatches();
        }}
      />

      <AssignStudentModal
        isOpen={Boolean(assignModalBatch)}
        onClose={() => setAssignModalBatch(null)}
        batch={assignModalBatch}
        onAssign={handleAssignStudent}
      />

      <RecordPaymentModal
        enrollmentId={recordFor}
        onClose={() => setRecordFor(null)}
        onRecorded={(message) => {
          addToast("success", message, "Payment recorded");
          setStudentsVersion((v) => v + 1);
        }}
      />

      <DeleteBatchModal
        isOpen={Boolean(deleteModalBatch)}
        onClose={() => setDeleteModalBatch(null)}
        batch={deleteModalBatch}
        onDelete={handleDeleteBatch}
      />

      {/* Bulk Delete Confirmation */}
      <ConfirmationModal
        isOpen={bulkDeleteConfirmOpen}
        onClose={() => setBulkDeleteConfirmOpen(false)}
        onConfirm={executeBulkDelete}
        title={`Delete ${selection.selectedCount} batch${selection.selectedCount === 1 ? "" : "es"}?`}
        message="This permanently removes the selected batches. Any batch that still has enrollments, lecture materials, exams, assignments, attendance sessions or lecturer assignments will be skipped and reported."
        confirmText={`Yes, Delete (${selection.selectedCount})`}
        variant="danger"
        isLoading={isBulkBusy}
      />

      {/* Per-item Bulk Outcome Summary */}
      <BulkResultModal
        isOpen={bulkOutcomes !== null}
        onClose={() => setBulkOutcomes(null)}
        title="Bulk Delete Results"
        verb="deleted"
        outcomes={bulkOutcomes || []}
      />

      {/* Toast Feedback */}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}
