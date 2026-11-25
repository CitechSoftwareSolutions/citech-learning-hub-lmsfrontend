'use client';

import React, { use, useCallback, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { RecordingForm } from '@/components/recordings/RecordingForm';
import { useKeyedLoad } from '@/components/recordings/useKeyedLoad';
import { ConfirmationModal } from '@/components/ui/ConfirmationModal';
import { ToastContainer, ToastMessage } from '@/components/ui/Toast';
import { Button } from '@/components/ui/Button';
import { AlertCircleIcon, RefreshCwIcon } from '@/components/ui/Icons';
import { fetchRecordingByIdApi, updateRecordingApi, type RecordingPayload } from '@/lib/recordings-api';

interface EditRecordingPageProps {
  params: Promise<{ id: string }>;
}

export default function EditRecordingPage({ params }: EditRecordingPageProps) {
  const { id: materialId } = use(params);
  const router = useRouter();

  const recording = useKeyedLoad(materialId, () => fetchRecordingByIdApi(materialId));

  const [pendingPayload, setPendingPayload] = useState<RecordingPayload | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const dismissToast = useCallback((id: string) => setToasts((prev) => prev.filter((t) => t.id !== id)), []);

  const executeSave = async () => {
    if (!pendingPayload) return;
    setIsSaving(true);
    setSaveError(null);
    try {
      const updated = await updateRecordingApi(materialId, pendingPayload);
      setPendingPayload(null);
      setToasts([{ id: String(Date.now()), type: 'success', title: 'Recording Updated', message: `"${updated.title}" was saved.` }]);
      // Stay locked until the page changes
      setTimeout(() => router.push('/admin/recordings'), 900);
    } catch (err) {
      setPendingPayload(null);
      setSaveError(err instanceof Error ? err.message : 'Failed to save the recording.');
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto font-sans text-slate-800 dark:text-slate-200 pb-20">
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      <div className="mb-2">
        <Link
          href="/admin/recordings"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-primary dark:hover:text-brand-400 transition-colors mb-3"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Recordings</span>
        </Link>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Edit Recording</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Update the details, video or access settings of this recording.</p>
      </div>

      {recording.loading && (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-2xs p-12 flex items-center justify-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <RefreshCwIcon className="w-4 h-4 animate-spin text-primary" />
          <span>Loading recording details...</span>
        </div>
      )}

      {recording.error && (
        <div className="bg-rose-50 dark:bg-rose-950/30 border border-rose-200/80 dark:border-rose-900/60 rounded-xl p-4 flex items-start gap-3 text-xs text-rose-800 dark:text-rose-300">
          <AlertCircleIcon className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <span className="font-semibold block">Could not load this recording</span>
            <span className="text-rose-700 dark:text-rose-400">{recording.error}</span>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={recording.reload}
            leftIcon={<RefreshCwIcon className="w-3.5 h-3.5" />}
            className="text-rose-800 dark:text-rose-300 border-rose-300 dark:border-rose-800 hover:bg-rose-100 dark:hover:bg-rose-950/50 cursor-pointer"
          >
            Retry
          </Button>
        </div>
      )}

      {recording.value && (
        <RecordingForm
          key={recording.value.material_id}
          mode="edit"
          recording={recording.value}
          isSubmitting={isSaving}
          submitError={saveError}
          onSubmit={(payload) => {
            setSaveError(null);
            setPendingPayload(payload);
          }}
          onCancel={() => router.push('/admin/recordings')}
        />
      )}

      <ConfirmationModal
        isOpen={Boolean(pendingPayload)}
        title="Save Recording Changes?"
        message={`Are you sure you want to save changes to "${pendingPayload?.title ?? recording.value?.title ?? ''}"?`}
        confirmLabel="Yes, Save"
        cancelLabel="Cancel"
        variant="primary"
        isLoading={isSaving}
        onConfirm={executeSave}
        onCancel={() => setPendingPayload(null)}
      />
    </div>
  );
}
