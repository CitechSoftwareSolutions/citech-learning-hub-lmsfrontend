import { apiRequest } from '@/services/api';
import type { CourseSummary } from '@/types/batch.types';

/**
 * Recording management (admin). Every call is signed in as the admin and reports real failures; nothing is
 * faked when the server says no. Courses, batches and modules come from their own APIs
 * (getCourses / getBatches / getModulesByCourseId), so what the forms offer is always what is in the database.
 */

export type RecordingItem = {
  material_id: number;
  title: string;
  description: string | null;
  /** Only older recordings that were uploaded as a file have this */
  file_url: string | null;
  /** The Vimeo video ID (only the ID is stored, never a link) */
  vimeo_video_id: string | null;
  /** Uploaded video kept as encrypted streaming: UPLOADING / PROCESSING / READY / FAILED */
  stream_status?: 'UPLOADING' | 'PROCESSING' | 'READY' | 'FAILED' | null;
  stream_error?: string | null;
  /** API path of the encrypted playlist, once READY */
  stream_url?: string | null;
  /** A recording added as a link to another site */
  video_link_url?: string | null;
  youtube_video_id?: string | null;
  thumbnail_url: string | null;
  duration_secs: number | null;
  duration_label: string | null;
  version: number;
  visibility: 'VISIBLE' | 'HIDDEN';
  deadline_at: string | null;
  status: 'ACTIVE' | 'INACTIVE';
  uploaded_at: string;
  module_id: number;
  module_name: string;
  course_id: number;
  course_name: string;
  batch_id: number;
  batch_name: string;
  uploaded_by_name: string;
};

export type RecordingsSummary = {
  total: number;
  active: number;
  visible: number;
  hidden: number;
};

export type RecordingsResponse = {
  recordings: RecordingItem[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    total_pages: number;
  };
  summary: RecordingsSummary;
};

export type RecordingFilters = {
  search: string;
  courseId: string;
  batchId: string;
  status: string;
  page: number;
  limit: number;
};

export type RecordingPayload = {
  title?: string;
  description?: string;
  batch_id?: number;
  module_id?: number;
  /** A Vimeo link or ID; the server keeps only the ID */
  vimeo_video_id?: string;
  /** A YouTube / other video link (a Vimeo link is stored as its id) */
  video_link_url?: string;
  thumbnail_url?: string | null;
  duration_secs?: number | null;
  visibility?: 'VISIBLE' | 'HIDDEN';
  deadline_at?: string | null;
  status?: 'ACTIVE' | 'INACTIVE';
};

type ApiEnvelope<T> = { success: boolean; message?: string; data: T };

export async function fetchRecordingsApi(filters: RecordingFilters): Promise<RecordingsResponse> {
  const query = new URLSearchParams();
  if (filters.search.trim()) query.set('search', filters.search.trim());
  if (filters.courseId) query.set('course_id', filters.courseId);
  if (filters.batchId) query.set('batch_id', filters.batchId);
  if (filters.status) query.set('status', filters.status);
  query.set('page', String(filters.page));
  query.set('limit', String(filters.limit));

  const res = await apiRequest<ApiEnvelope<RecordingsResponse>>(`/api/recordings?${query.toString()}`, {
    cache: 'no-store',
  });
  return res.data;
}

export async function fetchRecordingByIdApi(id: number | string): Promise<RecordingItem> {
  const res = await apiRequest<ApiEnvelope<RecordingItem>>(`/api/recordings/${id}`, { cache: 'no-store' });
  return res.data;
}

export async function createRecordingApi(payload: RecordingPayload): Promise<RecordingItem> {
  const res = await apiRequest<ApiEnvelope<RecordingItem>>('/api/recordings', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function updateRecordingApi(id: number | string, payload: RecordingPayload): Promise<RecordingItem> {
  const res = await apiRequest<ApiEnvelope<RecordingItem>>(`/api/recordings/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function deleteRecordingApi(id: number | string): Promise<void> {
  await apiRequest<ApiEnvelope<null>>(`/api/recordings/${id}`, { method: 'DELETE' });
}

/** Every course in the database, for the course pickers */
export async function fetchCourseOptions(): Promise<CourseSummary[]> {
  const res = await apiRequest<ApiEnvelope<CourseSummary[]>>('/api/courses', { cache: 'no-store' });
  return res.data || [];
}
