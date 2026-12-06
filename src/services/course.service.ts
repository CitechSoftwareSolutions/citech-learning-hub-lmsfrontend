import {
  Course,
  CourseFilters,
  CreateCourseInput,
  UpdateCourseInput,
  CourseSession,
  ExamItem,
  GenerateScheduleInput,
  RescheduleSessionInput,
  UpdateSessionInput,
  CreateExamInput,
  ApiResponse,
  CourseModule,
  CreateModuleInput,
  UpdateModuleInput,
  FreeCourseShare,
  FreeCourseNotifyResult,
  CourseOffer,
  CourseOfferInput,
  RunningOfferUpdate,
} from "../types/course.types";
import { apiRequest } from "./api";

import { lmsOrigin } from "@/lib/basePath";
/**
 * Fetch list of courses with optional backend query filters
 * Calls GET /api/courses
 */
export async function getCourses(filters: CourseFilters = {}): Promise<Course[]> {
  const params = new URLSearchParams();
  if (filters.search && filters.search.trim().length > 0) {
    params.append("search", filters.search.trim());
  }
  if (filters.status) {
    params.append("status", filters.status);
  }
  if (filters.minPrice !== undefined && filters.minPrice !== "") {
    params.append("minPrice", filters.minPrice.toString());
  }
  if (filters.maxPrice !== undefined && filters.maxPrice !== "") {
    params.append("maxPrice", filters.maxPrice.toString());
  }
  if (filters.minDurationWeeks !== undefined && filters.minDurationWeeks !== "") {
    params.append("minDurationWeeks", filters.minDurationWeeks.toString());
  }
  if (filters.maxDurationWeeks !== undefined && filters.maxDurationWeeks !== "") {
    params.append("maxDurationWeeks", filters.maxDurationWeeks.toString());
  }
  if (filters.sortBy) {
    params.append("sortBy", filters.sortBy);
  }
  if (filters.sortOrder) {
    params.append("sortOrder", filters.sortOrder);
  }

  const queryString = params.toString() ? `?${params.toString()}` : "";
  const response = await apiRequest<ApiResponse<Course[]>>(`/api/courses${queryString}`);
  const list = response.data || [];

  return list.map((item) => ({
    ...item,
    course_id: item.courseId ?? (item as unknown as { course_id?: number }).course_id,
    course_name: item.courseName ?? (item as unknown as { course_name?: string }).course_name,
  }));
}

/**
 * Fetch a single course by ID with all relations (pricing, batches, sessions, exams)
 * Calls GET /api/courses/:courseId
 */
export async function getCourseById(courseId: number): Promise<Course> {
  const response = await apiRequest<ApiResponse<Course>>(`/api/courses/${courseId}`);
  const item = response.data;
  return {
    ...item,
    course_id: item.courseId ?? (item as unknown as { course_id?: number }).course_id,
    course_name: item.courseName ?? (item as unknown as { course_name?: string }).course_name,
  };
}

/**
 * Create a new course with optional delivery options, payment options, and initial batch
 * Calls POST /api/courses
 */
export async function createCourse(input: CreateCourseInput): Promise<Course> {
  const response = await apiRequest<ApiResponse<Course>>("/api/courses", {
    method: "POST",
    body: JSON.stringify(input),
  });
  return response.data;
}

/**
 * Update an existing course
 * Calls PATCH /api/courses/:courseId
 */
export async function updateCourse(
  courseId: number,
  input: UpdateCourseInput
): Promise<Course> {
  const response = await apiRequest<ApiResponse<Course>>(`/api/courses/${courseId}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
  return response.data;
}

/**
 * Delete a course by ID
 * Calls DELETE /api/courses/:courseId
 */
export async function deleteCourse(courseId: number): Promise<Course> {
  const response = await apiRequest<ApiResponse<Course>>(`/api/courses/${courseId}`, {
    method: "DELETE",
  });
  return response.data;
}

/**
 * Generate recurring sessions for a batch
 * Calls POST /api/batches/:batchId/sessions/generate
 */
export async function generateBatchSchedule(
  batchId: number,
  input: GenerateScheduleInput
): Promise<CourseSession[]> {
  const response = await apiRequest<ApiResponse<CourseSession[]>>(
    `/api/batches/${batchId}/sessions/generate`,
    {
      method: "POST",
      body: JSON.stringify(input),
    }
  );
  return response.data || [];
}

/**
 * Get sessions for a batch
 * Calls GET /api/batches/:batchId/sessions
 */
export async function getBatchSessions(batchId: number): Promise<CourseSession[]> {
  const response = await apiRequest<ApiResponse<CourseSession[]>>(
    `/api/batches/${batchId}/sessions`
  );
  return response.data || [];
}

/**
 * Update session (e.g. liveUrl or title)
 * Calls PATCH /api/sessions/:sessionId
 */
export async function updateSession(
  sessionId: number,
  input: UpdateSessionInput
): Promise<CourseSession> {
  const response = await apiRequest<ApiResponse<CourseSession>>(
    `/api/sessions/${sessionId}`,
    {
      method: "PATCH",
      body: JSON.stringify(input),
    }
  );
  return response.data;
}

/**
 * Reschedule an individual session
 * Calls PATCH /api/sessions/:sessionId/reschedule
 */
export async function rescheduleSession(
  sessionId: number,
  input: RescheduleSessionInput
): Promise<CourseSession> {
  const response = await apiRequest<ApiResponse<CourseSession>>(
    `/api/sessions/${sessionId}/reschedule`,
    {
      method: "PATCH",
      body: JSON.stringify(input),
    }
  );
  return response.data;
}

/**
 * Create an exam for a batch
 * Calls POST /api/batches/:batchId/exams
 */
export async function createBatchExam(
  batchId: number,
  input: CreateExamInput
): Promise<ExamItem> {
  const response = await apiRequest<ApiResponse<ExamItem>>(
    `/api/batches/${batchId}/exams`,
    {
      method: "POST",
      body: JSON.stringify(input),
    }
  );
  return response.data;
}

/**
 * Get exams for a batch
 * Calls GET /api/batches/:batchId/exams
 */
export async function getBatchExams(batchId: number): Promise<ExamItem[]> {
  const response = await apiRequest<ApiResponse<ExamItem[]>>(
    `/api/batches/${batchId}/exams`
  );
  return response.data || [];
}

/**
 * Delete an exam
 * Calls DELETE /api/exams/:examId
 */
export async function deleteExam(examId: number): Promise<{ examId: number }> {
  const response = await apiRequest<ApiResponse<{ examId: number }>>(
    `/api/exams/${examId}`,
    {
      method: "DELETE",
    }
  );
  return response.data;
}

// ==========================================
// COURSE MODULE API FUNCTIONS
// ==========================================

/**
 * Get all modules for a course
 * Calls GET /api/courses/:courseId/modules
 */
export async function getModulesByCourseId(courseId: number): Promise<CourseModule[]> {
  const response = await apiRequest<ApiResponse<CourseModule[]>>(
    `/api/courses/${courseId}/modules`
  );
  return response.data || [];
}

/**
 * Create a new module for a course (with optional banner image + curriculum PDF uploads to R2)
 * Calls POST /api/courses/:courseId/modules  (multipart/form-data)
 */
export async function createCourseModule(
  courseId: number,
  input: CreateModuleInput,
  bannerFile?: File | null,
  curriculumFile?: File | null
): Promise<CourseModule> {
  const formData = new FormData();
  formData.append("moduleName", input.moduleName);
  if (input.description != null) formData.append("description", input.description);
  if (input.status) formData.append("status", input.status);
  if (input.curriculumText != null) formData.append("curriculumText", input.curriculumText);
  if (bannerFile) formData.append("banner", bannerFile);
  if (curriculumFile) formData.append("curriculum", curriculumFile);

  const response = await apiRequest<ApiResponse<CourseModule>>(
    `/api/courses/${courseId}/modules`,
    { method: "POST", body: formData }
  );
  return response.data;
}

/**
 * Update a module (with optional new banner image + curriculum PDF uploads to R2)
 * Calls PATCH /api/courses/:courseId/modules/:moduleId  (multipart/form-data)
 */
export async function updateCourseModule(
  courseId: number,
  moduleId: number,
  input: UpdateModuleInput,
  bannerFile?: File | null,
  curriculumFile?: File | null
): Promise<CourseModule> {
  const formData = new FormData();
  if (input.moduleName != null) formData.append("moduleName", input.moduleName);
  if (input.description !== undefined) formData.append("description", input.description ?? "");
  if (input.status) formData.append("status", input.status);
  if (input.curriculumText !== undefined) formData.append("curriculumText", input.curriculumText ?? "");
  if (bannerFile) formData.append("banner", bannerFile);
  if (curriculumFile) formData.append("curriculum", curriculumFile);

  const response = await apiRequest<ApiResponse<CourseModule>>(
    `/api/courses/${courseId}/modules/${moduleId}`,
    { method: "PATCH", body: formData }
  );
  return response.data;
}

/**
 * Delete a module
 * Calls DELETE /api/courses/:courseId/modules/:moduleId
 */
export async function deleteCourseModule(
  courseId: number,
  moduleId: number
): Promise<CourseModule> {
  const response = await apiRequest<ApiResponse<CourseModule>>(
    `/api/courses/${courseId}/modules/${moduleId}`,
    { method: "DELETE" }
  );
  return response.data;
}

// ==========================================
// FEATURED COURSES & LIMITED-TIME OFFERS
// ==========================================

/**
 * Feature / unfeature a course on the public website
 * Calls PATCH /api/courses/:courseId/featured
 */
export async function setCourseFeatured(
  courseId: number,
  isFeatured: boolean
): Promise<{ courseId: number; isFeatured: boolean; featuredAt: string | null }> {
  const response = await apiRequest<ApiResponse<{ courseId: number; isFeatured: boolean; featuredAt: string | null }>>(
    `/api/courses/${courseId}/featured`,
    { method: "PATCH", body: JSON.stringify({ isFeatured }) }
  );
  return response.data;
}

/**
 * Every offer of a course, newest first (running, scheduled and ended)
 * Calls GET /api/courses/:courseId/offers
 */
export async function getCourseOffers(courseId: number): Promise<CourseOffer[]> {
  const response = await apiRequest<ApiResponse<CourseOffer[]>>(`/api/courses/${courseId}/offers`);
  return response.data || [];
}

/**
 * Create a limited-time offer
 * Calls POST /api/courses/:courseId/offers
 */
export async function createCourseOffer(courseId: number, input: CourseOfferInput): Promise<CourseOffer> {
  const response = await apiRequest<ApiResponse<CourseOffer>>(`/api/courses/${courseId}/offers`, {
    method: "POST",
    body: JSON.stringify(input),
  });
  return response.data;
}

/**
 * Edit an offer: everything while scheduled, only label / end date once running
 * Calls PATCH /api/courses/:courseId/offers/:offerId
 */
export async function updateCourseOffer(
  courseId: number,
  offerId: number,
  input: Partial<CourseOfferInput> | RunningOfferUpdate
): Promise<CourseOffer> {
  const response = await apiRequest<ApiResponse<CourseOffer>>(`/api/courses/${courseId}/offers/${offerId}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
  return response.data;
}

/**
 * End an offer now (kept as history)
 * Calls POST /api/courses/:courseId/offers/:offerId/end
 */
export async function endCourseOffer(courseId: number, offerId: number): Promise<CourseOffer> {
  const response = await apiRequest<ApiResponse<CourseOffer>>(`/api/courses/${courseId}/offers/${offerId}/end`, {
    method: "POST",
  });
  return response.data;
}

/**
 * Delete an offer that has not started yet
 * Calls DELETE /api/courses/:courseId/offers/:offerId
 */
export async function deleteCourseOffer(courseId: number, offerId: number): Promise<{ offerId: number }> {
  const response = await apiRequest<ApiResponse<{ offerId: number }>>(`/api/courses/${courseId}/offers/${offerId}`, {
    method: "DELETE",
  });
  return response.data;
}

// ==========================================
// COVER IMAGE & FREE COURSE SHARING
// ==========================================

/**
 * Upload or replace a course's cover image
 * Calls PUT /api/courses/:courseId/cover  (multipart/form-data, field "cover")
 */
export async function uploadCourseCover(
  courseId: number,
  file: File
): Promise<{ courseId: number; coverImageKey: string }> {
  const formData = new FormData();
  formData.append("cover", file);
  const response = await apiRequest<ApiResponse<{ courseId: number; coverImageKey: string }>>(
    `/api/courses/${courseId}/cover`,
    { method: "PUT", body: formData }
  );
  return response.data;
}

/**
 * Remove a course's cover image
 * Calls DELETE /api/courses/:courseId/cover
 */
export async function removeCourseCover(courseId: number): Promise<{ courseId: number; coverImageKey: null }> {
  const response = await apiRequest<ApiResponse<{ courseId: number; coverImageKey: null }>>(
    `/api/courses/${courseId}/cover`,
    { method: "DELETE" }
  );
  return response.data;
}

/** The origin this frontend is served from, so shared links point back here */
function currentOrigin(): string | undefined {
  return typeof window !== "undefined" ? lmsOrigin() : undefined;
}

/**
 * Copyable share message and public link of a free course
 * Calls GET /api/courses/:courseId/free-share
 */
export async function getFreeCourseShare(courseId: number): Promise<FreeCourseShare> {
  const origin = currentOrigin();
  const query = origin ? `?baseUrl=${encodeURIComponent(origin)}` : "";
  const response = await apiRequest<ApiResponse<FreeCourseShare>>(
    `/api/courses/${courseId}/free-share${query}`
  );
  return response.data;
}

/**
 * Announce a free course to every active student
 * Calls POST /api/courses/:courseId/free-share/notify
 */
export async function notifyStudentsAboutFreeCourse(courseId: number): Promise<FreeCourseNotifyResult> {
  const response = await apiRequest<ApiResponse<FreeCourseNotifyResult>>(
    `/api/courses/${courseId}/free-share/notify`,
    { method: "POST", body: JSON.stringify({ baseUrl: currentOrigin() }) }
  );
  return response.data;
}

/**
 * Add one extra session to a batch, outside its weekly schedule
 * Calls POST /api/batches/:batchId/sessions
 */
export async function addExtraSession(
  batchId: number,
  input: { title: string; scheduledStartAt: string; scheduledEndAt: string; timezone: string }
): Promise<CourseSession[]> {
  const response = await apiRequest<ApiResponse<CourseSession[]>>(`/api/batches/${batchId}/sessions`, {
    method: "POST",
    body: JSON.stringify(input),
  });
  return response.data;
}

/**
 * Remove a session that has not started yet
 * Calls DELETE /api/sessions/:sessionId
 */
export async function deleteUpcomingSession(sessionId: number): Promise<void> {
  await apiRequest(`/api/sessions/${sessionId}`, { method: "DELETE" });
}
