import {
  Batch,
  BatchFilters,
  CreateBatchInput,
  AssignStudentInput,
  EnrollmentResult,
  CourseSummary,
  ApiResponse,
  BatchStudent,
  UpdateBatchStudentInput,
} from "../types/batch.types";
import { apiRequest } from "./api";

/**
 * Fetch list of batches with optional backend query filters
 * Calls GET /api/batches
 */
export async function getBatches(filters: BatchFilters = {}): Promise<Batch[]> {
  const params = new URLSearchParams();
  if (filters.search) params.append("search", filters.search);
  if (filters.courseId) params.append("courseId", filters.courseId.toString());
  if (filters.batchType) params.append("batchType", filters.batchType);
  if (filters.status) params.append("status", filters.status);
  if (filters.accessStatus) params.append("accessStatus", filters.accessStatus);
  if (filters.minCapacity) params.append("minCapacity", filters.minCapacity.toString());
  if (filters.maxCapacity) params.append("maxCapacity", filters.maxCapacity.toString());
  if (filters.startDateFrom) params.append("startDateFrom", filters.startDateFrom);
  if (filters.startDateTo) params.append("startDateTo", filters.startDateTo);
  if (filters.sortBy) params.append("sortBy", filters.sortBy);
  if (filters.sortOrder) params.append("sortOrder", filters.sortOrder);

  const queryString = params.toString() ? `?${params.toString()}` : "";
  const response = await apiRequest<ApiResponse<Batch[]>>(`/api/batches${queryString}`);
  return response.data || [];
}

/**
 * Fetch a single batch by ID
 * Calls GET /api/batches/:batchId
 */
export async function getBatchById(batchId: number): Promise<Batch> {
  const response = await apiRequest<ApiResponse<Batch>>(`/api/batches/${batchId}`);
  return response.data;
}

/**
 * Create a new batch
 * Calls POST /api/batches
 */
/** The next batch name for a course from its reference, e.g. PF-JAN-B01 (null when the course has none) */
export async function suggestBatchName(courseId: number, startDate?: string): Promise<string | null> {
  const qs = new URLSearchParams({ courseId: String(courseId), ...(startDate ? { startDate } : {}) });
  const res = await apiRequest<{ success: boolean; data: { batchName: string | null } }>(`/api/batches/suggest-name?${qs}`);
  return res.data?.batchName ?? null;
}

export async function createBatch(input: CreateBatchInput): Promise<Batch> {
  const response = await apiRequest<ApiResponse<Batch>>("/api/batches", {
    method: "POST",
    body: JSON.stringify(input),
  });
  return response.data;
}

/**
 * Edit a batch's details after it was created
 * Calls PATCH /api/batches/:batchId
 */
export async function updateBatch(
  batchId: number,
  input: Partial<
    Pick<
      Batch,
      "courseId" | "batchName" | "batchType" | "startDate" | "endDate" | "capacity" | "accessStatus" | "status" | "scheduleLabel" | "scheduleDetails"
    >
  >
): Promise<Batch> {
  const response = await apiRequest<ApiResponse<Batch>>(`/api/batches/${batchId}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
  return response.data;
}

/**
 * Set or clear a batch's WhatsApp group link
 * Calls PATCH /api/batches/:batchId/whatsapp-group
 */
export async function updateBatchGroupLink(batchId: number, whatsappGroupUrl: string): Promise<Batch> {
  const response = await apiRequest<ApiResponse<Batch>>(`/api/batches/${batchId}/whatsapp-group`, {
    method: "PATCH",
    body: JSON.stringify({ whatsappGroupUrl }),
  });
  return response.data;
}

/**
 * Email a batch's WhatsApp group link to every student in it
 * Calls POST /api/batches/:batchId/send-group-link
 */
export async function sendBatchGroupLink(batchId: number): Promise<{ total: number; sent: number; failed: number }> {
  const response = await apiRequest<ApiResponse<{ total: number; sent: number; failed: number }>>(
    `/api/batches/${batchId}/send-group-link`,
    { method: "POST" }
  );
  return response.data;
}

/**
 * Assign a student to a batch
 * Calls POST /api/batches/:batchId/students
 */
export async function assignStudentToBatch(
  batchId: number,
  input: AssignStudentInput
): Promise<EnrollmentResult> {
  const response = await apiRequest<ApiResponse<EnrollmentResult>>(
    `/api/batches/${batchId}/students`,
    {
      method: "POST",
      body: JSON.stringify(input),
    }
  );
  return response.data;
}

/**
 * The students in a batch
 * Calls GET /api/batches/:batchId/students
 */
export async function getBatchStudents(batchId: number): Promise<BatchStudent[]> {
  const response = await apiRequest<ApiResponse<BatchStudent[]>>(`/api/batches/${batchId}/students`);
  return response.data || [];
}

/**
 * Change a student's status, access or team in a batch, or move them to another batch of the course
 * Calls PATCH /api/batches/:batchId/students/:enrollmentId
 */
export async function updateBatchStudent(
  batchId: number,
  enrollmentId: number,
  input: UpdateBatchStudentInput
): Promise<EnrollmentResult> {
  const response = await apiRequest<ApiResponse<EnrollmentResult>>(`/api/batches/${batchId}/students/${enrollmentId}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
  return response.data;
}

/**
 * Take a student out of a batch (only when they have no payments in it)
 * Calls DELETE /api/batches/:batchId/students/:enrollmentId
 */
export async function removeBatchStudent(batchId: number, enrollmentId: number): Promise<void> {
  await apiRequest(`/api/batches/${batchId}/students/${enrollmentId}`, { method: "DELETE" });
}

/**
 * Delete a batch by ID
 * Calls DELETE /api/batches/:batchId
 */
export async function deleteBatch(batchId: number): Promise<Batch> {
  const response = await apiRequest<ApiResponse<Batch>>(`/api/batches/${batchId}`, {
    method: "DELETE",
  });
  return response.data;
}

/**
 * Fetch available courses for dropdown filter and creation
 * Calls GET /api/courses
 */
export async function getCourses(): Promise<CourseSummary[]> {
  try {
    const response = await apiRequest<ApiResponse<CourseSummary[]>>("/api/courses");
    return response.data || [];
  } catch (error) {
    console.error("Failed to load courses:", error);
    return [];
  }
}
