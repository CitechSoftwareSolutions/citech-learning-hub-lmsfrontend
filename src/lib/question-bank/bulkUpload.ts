import { API_BASE, ApiError } from '@/lib/api';

export type BulkOption = { option_text: string; is_correct: boolean; explanation?: string };
export type BulkUploadItem = {
  item_id: number;
  row_number: number;
  course_id?: number | null;
  question_type: 'mcq' | 'single_choice' | 'matching' | 'true_false' | 'short_answer' | 'essay' | string;
  category: 'modular' | 'final' | string;
  module_id: number | null;
  module_name: string | null;
  question_text: string;
  marks: number | null;
  difficulty: 'easy' | 'medium' | 'hard' | null;
  options: BulkOption[];
  model_answer: string | null;
  explanation: string | null;
  validation_errors: string[];
  validation_warnings: string[];
  is_valid: boolean;
  is_included: boolean;
};

async function readJson(response: Response) {
  const json = await response.json();
  if (!response.ok || json.success === false) throw new ApiError(json.message || 'Request failed', json.errors, json.data);
  return json.data;
}

export async function uploadBulkQuestions(courseId: number, file: File) {
  const form = new FormData();
  form.append('file', file);
  return readJson(await fetch(`${API_BASE}/courses/${courseId}/question-bank/bulk-upload`, { method: 'POST', body: form }));
}

export async function fetchBulkUploadItem(batchId: number, index: number) {
  return await readJson(await fetch(`${API_BASE}/question-bulk-upload/${batchId}/items?index=${index}`)) as { item: BulkUploadItem; current_index: number; total_items: number };
}

export async function fetchAllBulkUploadItems(batchId: number) {
  return await readJson(await fetch(`${API_BASE}/question-bulk-upload/${batchId}/items?all=true`)) as { items: BulkUploadItem[]; total_items: number };
}

export async function updateBulkUploadItem(itemId: number, item: Omit<BulkUploadItem, 'item_id' | 'row_number' | 'validation_errors' | 'validation_warnings' | 'is_valid' | 'is_included'>) {
  return await readJson(await fetch(`${API_BASE}/question-bulk-upload/items/${itemId}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(item) })) as BulkUploadItem;
}

export async function setBulkUploadItemIncluded(itemId: number, isIncluded: boolean) {
  return await readJson(await fetch(`${API_BASE}/question-bulk-upload/items/${itemId}/exclude`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ is_included: isIncluded }) })) as BulkUploadItem;
}

export async function publishBulkUpload(batchId: number) {
  return readJson(await fetch(`${API_BASE}/question-bulk-upload/${batchId}/publish`, { method: 'POST' }));
}

export async function discardBulkUpload(batchId: number) {
  return readJson(await fetch(`${API_BASE}/question-bulk-upload/${batchId}`, { method: 'DELETE' }));
}

export function downloadBulkUploadTemplate() {
  window.location.assign(`${API_BASE}/question-bank/bulk-upload-template`);
}
