'use client';

import React, { useCallback, useState } from 'react';
import { useRouter } from 'next/navigation';
import { RecordingManagementHeader } from '@/components/recordings/RecordingManagementHeader';
import { RecordingToolbar } from '@/components/recordings/RecordingToolbar';
import { RecordingTable } from '@/components/recordings/RecordingTable';
import { RecordingCardsMobile } from '@/components/recordings/RecordingCardsMobile';
import { RecordingDetailDrawer } from '@/components/recordings/RecordingDetailDrawer';
import { useKeyedLoad } from '@/components/recordings/useKeyedLoad';
import { MaterialPaginationBar } from '@/components/materials/MaterialPaginationBar';
import { ConfirmationModal } from '@/components/ui/ConfirmationModal';
import { ToastContainer, ToastMessage } from '@/components/ui/Toast';
import { Button } from '@/components/ui/Button';
import { AlertCircleIcon, RefreshCwIcon } from '@/components/ui/Icons';
import {
  deleteRecordingApi,
  fetchCourseOptions,
  fetchRecordingsApi,
  updateRecordingApi,
  type RecordingFilters,
  type RecordingItem,
} from '@/lib/recordings-api';
import { getBatches } from '@/services/batch.service';

const DEFAULT_FILTERS: RecordingFilters = {
  search: '',
  courseId: '',
  batchId: '',
  status: '',
  page: 1,
  limit: 10,
};

export default function AdminRecordingsPage() {
  const router = useRouter();
  const [filters, setFilters] = useState<RecordingFilters>(DEFAULT_FILTERS);

  // Everything on this page comes from the database
  const recordings = useKeyedLoad(JSON.stringify(filters), () => fetchRecordingsApi(filters));
  const courses = useKeyedLoad('courses', fetchCourseOptions);
  const batches = useKeyedLoad(`batches:${filters.courseId || 'all'}`, () =>
    getBatches(filters.courseId ? { courseId: filters.courseId } : {})
  );

  const [detailRecording, setDetailRecording] = useState<RecordingItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<RecordingItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const addToast = useCallback((type: ToastMessage['type'], message: string, title?: string) => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, type, title, message }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 5000);
  }, []);
  const dismissToast = useCallback((id: string) => setToasts((prev) => prev.filter((t) => t.id !== id)), []);

  const items = recordings.value?.recordings ?? [];
  const pagination = recordings.value?.pagination;
  const isFiltering = Boolean(filters.search.trim() || filters.courseId || filters.batchId || filters.status);

  const goToAdd = () => router.push('/admin/recordings/upload');
  const goToEdit = (rec: RecordingItem) => router.push(`/admin/recordings/${rec.material_id}/edit`);

  const handleToggleVisibility = async (rec: RecordingItem) => {
    const next = rec.visibility === 'VISIBLE' ? 'HIDDEN' : 'VISIBLE';
    try {
      const updated = await updateRecordingApi(rec.material_id, { visibility: next });
      addToast(
        'success',
        `"${rec.title}" is now ${next === 'VISIBLE' ? 'visible to students' : 'hidden from students'}.`,
        'Visibility Updated'
      );
      setDetailRecording((current) => (current && current.material_id === rec.material_id ? updated : current));
      recordings.reload();
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Failed to update the recording.', 'Update Error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await deleteRecordingApi(deleteTarget.material_id);
      addToast('info', `"${deleteTarget.title}" has been deleted.`, 'Recording Deleted');
      if (detailRecording?.material_id === deleteTarget.material_id) setDetailRecording(null);
      setDeleteTarget(null);
      // Deleting the last recording on a later page would leave that page empty
      if (items.length === 1 && filters.page > 1) setFilters((f) => ({ ...f, page: f.page - 1 }));
      else recordings.reload();
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Failed to delete the recording.', 'Delete Error');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6 font-sans text-slate-800 dark:text-slate-200 pb-12">
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      <RecordingManagementHeader onCreateClick={goToAdd} summary={recordings.latest?.summary} />

      <RecordingToolbar
        filters={filters}
        courses={courses.value ?? []}
        batches={batches.value ?? []}
        onFilterChange={setFilters}
        onResetFilters={() => setFilters(DEFAULT_FILTERS)}
        onRefresh={recordings.reload}
        isLoading={recordings.loading}
      />

      {recordings.error && (
        <div className="bg-rose-50 dark:bg-rose-950/30 border border-rose-200/80 dark:border-rose-900/60 rounded-xl p-4 flex items-start gap-3 text-xs text-rose-800 dark:text-rose-300">
          <AlertCircleIcon className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <span className="font-semibold block">Failed to load recordings</span>
            <span className="text-rose-700 dark:text-rose-400">{recordings.error}</span>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={recordings.reload}
            leftIcon={<RefreshCwIcon className="w-3.5 h-3.5" />}
            className="text-rose-800 dark:text-rose-300 border-rose-300 dark:border-rose-800 hover:bg-rose-100 dark:hover:bg-rose-950/50 cursor-pointer"
          >
            Retry
          </Button>
        </div>
      )}

      {!recordings.error && (
        <>
          <RecordingTable
            recordings={items}
            isLoading={recordings.loading}
            onViewDetails={setDetailRecording}
            onEditClick={goToEdit}
            onDeleteClick={setDeleteTarget}
            onToggleVisibility={handleToggleVisibility}
            onCreateClick={goToAdd}
            isFiltering={isFiltering}
          />
          <RecordingCardsMobile
            recordings={items}
            isLoading={recordings.loading}
            onViewDetails={setDetailRecording}
            onEditClick={goToEdit}
            onDeleteClick={setDeleteTarget}
            onToggleVisibility={handleToggleVisibility}
          />
        </>
      )}

      {pagination && items.length > 0 && (
        <MaterialPaginationBar
          pagination={{ page: pagination.page, limit: pagination.limit, total: pagination.total, totalPages: pagination.total_pages }}
          onPageChange={(page) => setFilters((f) => ({ ...f, page }))}
          onLimitChange={(limit) => setFilters((f) => ({ ...f, limit, page: 1 }))}
          isLoading={recordings.loading}
          itemLabel="recordings"
        />
      )}

      <RecordingDetailDrawer
        isOpen={Boolean(detailRecording)}
        onClose={() => setDetailRecording(null)}
        recording={detailRecording}
        onEditClick={goToEdit}
        onDeleteClick={setDeleteTarget}
        onToggleVisibility={handleToggleVisibility}
      />

      <ConfirmationModal
        isOpen={Boolean(deleteTarget)}
        title="Delete this recording?"
        message={`"${deleteTarget?.title ?? ''}" will be removed for everyone, together with the students' watch progress on it. This cannot be undone.`}
        confirmLabel="Yes, Delete"
        variant="danger"
        isLoading={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
