'use client';

import React, { useCallback, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { RecordingForm } from '@/components/recordings/RecordingForm';
import { ToastContainer, ToastMessage } from '@/components/ui/Toast';
import { createRecordingApi, type RecordingPayload } from '@/lib/recordings-api';

export default function AddRecordingPage() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const dismissToast = useCallback((id: string) => setToasts((prev) => prev.filter((t) => t.id !== id)), []);

  const handleSubmit = async (payload: RecordingPayload) => {
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      const created = await createRecordingApi(payload);
      setToasts([{ id: String(Date.now()), type: 'success', title: 'Recording Added', message: `"${created.title}" was added.` }]);
      // Stay locked until the page changes, so a second click cannot add it twice
      setTimeout(() => router.push('/admin/recordings'), 900);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Failed to add the recording.');
      setIsSubmitting(false);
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
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Add Recording</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Upload a class video (encrypted, cannot be downloaded) or add a Vimeo / YouTube link, and choose where it belongs.
        </p>
      </div>

      <RecordingForm
        mode="create"
        isSubmitting={isSubmitting}
        submitError={submitError}
        onSubmit={handleSubmit}
        onCancel={() => router.push('/admin/recordings')}
        onUploaded={() => {
          setToasts([{ id: String(Date.now()), type: 'success', title: 'Recording Ready', message: 'The video was uploaded and secured for streaming.' }]);
          setTimeout(() => router.push('/admin/recordings'), 1200);
        }}
      />
    </div>
  );
}
