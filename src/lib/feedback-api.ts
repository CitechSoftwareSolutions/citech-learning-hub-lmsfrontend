import { API_BASE, authFetch } from "./auth-api";

export type FeedbackType = "COURSE" | "LECTURE" | "QUIZ" | "GENERAL";
export type FeedbackStatus = "PENDING" | "REVIEWED" | "RESOLVED" | "ARCHIVED";

export interface StudentFeedbackItem {
  feedbackId: number;
  studentId: number;
  feedbackType: FeedbackType;
  courseId?: number | null;
  batchId?: number | null;
  recordingId?: number | null;
  examId?: number | null;
  rating: number;
  category?: string | null;
  subject?: string | null;
  comment: string;
  isAnonymous: boolean;
  status: FeedbackStatus;
  adminResponse?: string | null;
  reviewedBy?: number | null;
  reviewedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  student?: {
    studentCode: string;
    user?: {
      userId: number;
      fullName: string;
      email: string;
      profileImage?: string | null;
    };
  };
  course?: {
    courseId: number;
    courseName: string;
  } | null;
  batch?: {
    batchId: number;
    batchName: string;
  } | null;
  reviewer?: {
    userId?: number;
    fullName?: string;
  } | null;
}

export interface FeedbackStats {
  totalCount: number;
  pendingCount: number;
  reviewedCount: number;
  resolvedCount: number;
  archivedCount: number;
  averageRating: number;
  ratingDistribution: Record<number, number>;
}

export interface FeedbackTargetCourse {
  courseId: number;
  courseName: string;
  batchId: number;
  batchName: string;
}

export interface FeedbackTargetLecture {
  materialId: number;
  title: string;
  materialType: string;
  courseId: number;
  courseName: string;
}

export interface FeedbackTargetQuiz {
  examId: number;
  title: string;
  examType: string;
  courseId: number;
  courseName: string;
}

export interface FeedbackTargets {
  courses: FeedbackTargetCourse[];
  lectures: FeedbackTargetLecture[];
  quizzes: FeedbackTargetQuiz[];
}

export interface CreateFeedbackPayload {
  feedbackType: FeedbackType;
  rating: number;
  comment: string;
  subject?: string;
  category?: string;
  courseId?: number;
  batchId?: number;
  recordingId?: number;
  examId?: number;
  isAnonymous?: boolean;
}

export interface ReviewFeedbackPayload {
  status?: FeedbackStatus;
  adminResponse?: string;
}

/**
 * Fetch authenticated student's feedback history
 */
export async function fetchStudentFeedbacks(): Promise<StudentFeedbackItem[]> {
  const res = await authFetch(`${API_BASE}/feedback/mine?_t=${Date.now()}`, {
    cache: "no-store",
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || "Failed to load your feedback history.");
  }
  const json = await res.json();
  return json.data || [];
}

/**
 * Fetch targets (courses, lectures, quizzes) for student submission form
 */
export async function fetchFeedbackTargets(): Promise<FeedbackTargets> {
  const res = await authFetch(`${API_BASE}/feedback/targets?_t=${Date.now()}`, {
    cache: "no-store",
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || "Failed to load feedback options.");
  }
  const json = await res.json();
  return json.data || { courses: [], lectures: [], quizzes: [] };
}

/**
 * Submit feedback from student
 */
export async function submitStudentFeedback(payload: CreateFeedbackPayload): Promise<StudentFeedbackItem> {
  const res = await authFetch(`${API_BASE}/feedback`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || "Failed to submit feedback.");
  }
  const json = await res.json();
  return json.data;
}

/**
 * Admin: List feedbacks with filters, search, and pagination
 */
export async function fetchAdminFeedbacks(params: {
  status?: string;
  feedbackType?: string;
  rating?: string;
  search?: string;
  page?: number;
  limit?: number;
} = {}): Promise<{ items: StudentFeedbackItem[]; total: number; page: number; totalPages: number }> {
  const searchParams = new URLSearchParams();
  if (params.status && params.status !== "ALL") searchParams.set("status", params.status);
  if (params.feedbackType && params.feedbackType !== "ALL") searchParams.set("feedbackType", params.feedbackType);
  if (params.rating && params.rating !== "ALL") searchParams.set("rating", params.rating);
  if (params.search) searchParams.set("search", params.search);
  if (params.page) searchParams.set("page", String(params.page));
  if (params.limit) searchParams.set("limit", String(params.limit));

  const res = await authFetch(`${API_BASE}/feedback/admin?${searchParams.toString()}&_t=${Date.now()}`, {
    cache: "no-store",
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || "Failed to load feedback records.");
  }
  const json = await res.json();
  return {
    items: json.data || [],
    total: json.pagination?.total || 0,
    page: json.pagination?.page || 1,
    totalPages: json.pagination?.totalPages || 1,
  };
}

/**
 * Admin: Fetch feedback statistics
 */
export async function fetchAdminFeedbackStats(): Promise<FeedbackStats> {
  const res = await authFetch(`${API_BASE}/feedback/admin/stats?_t=${Date.now()}`, {
    cache: "no-store",
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || "Failed to load feedback stats.");
  }
  const json = await res.json();
  return json.data;
}

/**
 * Admin: Review feedback (change status & reply)
 */
export async function reviewAdminFeedback(
  feedbackId: number,
  payload: ReviewFeedbackPayload
): Promise<StudentFeedbackItem> {
  const res = await authFetch(`${API_BASE}/feedback/admin/${feedbackId}/review`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || "Failed to update feedback review.");
  }
  const json = await res.json();
  return json.data;
}

/**
 * Admin: Fetch single feedback detail by ID
 */
export async function fetchAdminFeedbackDetail(feedbackId: number | string): Promise<StudentFeedbackItem> {
  const res = await authFetch(`${API_BASE}/feedback/admin/${feedbackId}?_t=${Date.now()}`, {
    cache: "no-store",
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || "Failed to load feedback details.");
  }
  const json = await res.json();
  return json.data;
}

/**
 * Admin: Bulk delete feedbacks
 */
export async function bulkDeleteFeedback(feedbackIds: number[]) {
  const res = await authFetch(`${API_BASE}/feedback/admin/bulk-delete`, {
    method: "POST",
    body: JSON.stringify({ feedbackIds }),
  });
  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to bulk delete feedback records.");
  }
  return json.data;
}

/**
 * Admin: Bulk update feedback status
 */
export async function bulkUpdateFeedbackStatus(feedbackIds: number[], status: FeedbackStatus) {
  const res = await authFetch(`${API_BASE}/feedback/admin/bulk-status`, {
    method: "POST",
    body: JSON.stringify({ feedbackIds, status }),
  });
  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to bulk update feedback status.");
  }
  return json.data;
}

