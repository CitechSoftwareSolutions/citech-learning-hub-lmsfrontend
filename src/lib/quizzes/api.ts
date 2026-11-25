import { API_BASE } from "@/lib/api";

export type Batch = {
  batch_id: number;
  course_id: number;
  batch_name: string;
  start_date: string;
  end_date: string;
  status: string;
};

export type QuizItem = {
  quiz_id: number;
  quiz_code: string;
  title: string;
  batch_id: number;
  batch_name: string;
  module_id: number | null;
  module_name: string;
  category: "modular" | "final";
  questions_count: number;
  duration_mins: number;
  start_at: string;
  end_at: string;
  status: "SCHEDULED" | "ONGOING" | "COMPLETED" | "DRAFT" | string;
  raw_status: string;
  total_marks: number;
  pass_marks: number;
  selection_mode: "manual" | "automatic";
  attempts_count: number;
};

export type CreateQuizPayload = {
  title: string;
  batch_id: number;
  module_id?: number | null;
  category?: "modular" | "final";
  duration_mins: number;
  start_at: string;
  end_at: string;
  pass_marks: number;
  total_marks: number;
  status: "DRAFT" | "PUBLISHED";
  exam_type?: "MOCK" | "QUIZ" | "FINAL" | "MIDTERM";
  price?: number;
  currency_code?: string;
  selection_mode: "manual" | "automatic";
  question_ids?: number[];
  question_pool?: "module" | "final" | "all";
  total_questions?: number;
  easy_count?: number;
  medium_count?: number;
  hard_count?: number;
  random_per_student?: boolean;
};

export type ReschedulePayload = {
  start_at: string;
  end_at: string;
  reschedule_reason?: string;
  notify_students?: boolean;
};

export const FALLBACK_BATCHES: Batch[] = [
  {
    batch_id: 1,
    course_id: 3,
    batch_name: "September Cohort",
    start_date: "2026-09-01T00:00:00.000Z",
    end_date: "2026-11-24T00:00:00.000Z",
    status: "ACTIVE",
  },
  {
    batch_id: 2,
    course_id: 4,
    batch_name: "RCA October Cohort",
    start_date: "2026-10-01T00:00:00.000Z",
    end_date: "2026-11-26T00:00:00.000Z",
    status: "ACTIVE",
  },
  {
    batch_id: 3,
    course_id: 1,
    batch_name: "Batch 2023-A",
    start_date: "2026-01-01T00:00:00.000Z",
    end_date: "2026-12-31T00:00:00.000Z",
    status: "ACTIVE",
  },
  {
    batch_id: 4,
    course_id: 1,
    batch_name: "Batch 2023-B",
    start_date: "2026-06-01T00:00:00.000Z",
    end_date: "2026-12-31T00:00:00.000Z",
    status: "ACTIVE",
  },
];

/** Dynamic status computation helper for admin and student UI */
export function computeQuizStatus(startAt: string, endAt: string, rawStatus?: string): string {
  const statusUpper = (rawStatus || "").toUpperCase();
  if (statusUpper === "DRAFT") return "DRAFT";
  if (statusUpper === "COMPLETED") return "COMPLETED";

  const now = new Date();
  const start = new Date(startAt);
  const end = new Date(endAt);

  if (!isNaN(start.getTime()) && start > now) {
    return "SCHEDULED";
  }
  if (!isNaN(start.getTime()) && !isNaN(end.getTime()) && start <= now && end >= now) {
    return "ONGOING";
  }
  if (!isNaN(end.getTime()) && end < now) {
    return "COMPLETED";
  }
  return statusUpper === "PUBLISHED" ? "SCHEDULED" : "DRAFT";
}

const QUIZZES_STORAGE_KEY = "citech_lms_quizzes_v1";

export function getLocalQuizzes(): QuizItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(QUIZZES_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveLocalQuiz(quiz: QuizItem): QuizItem {
  if (typeof window === "undefined") return quiz;
  try {
    const existing = getLocalQuizzes();
    const updated = [quiz, ...existing.filter((q) => q.quiz_id !== quiz.quiz_id)];
    localStorage.setItem(QUIZZES_STORAGE_KEY, JSON.stringify(updated));
  } catch (err) {
    console.warn("Failed to save quiz to localStorage:", err);
  }
  return quiz;
}

export function deleteLocalQuiz(quizId: number): void {
  if (typeof window === "undefined") return;
  try {
    const existing = getLocalQuizzes();
    const updated = existing.filter((q) => q.quiz_id !== quizId);
    localStorage.setItem(QUIZZES_STORAGE_KEY, JSON.stringify(updated));
  } catch (err) {
    console.warn("Failed to delete local quiz:", err);
  }
}

export async function getBatchesApi(): Promise<Batch[]> {
  try {
    const res = await fetch(`${API_BASE}/batches`);
    if (res.ok) {
      const contentType = res.headers.get("content-type") || "";
      if (contentType.includes("application/json")) {
        const json = await res.json();
        const batches = json?.data;
        if (Array.isArray(batches) && batches.length > 0) {
          return batches;
        }
      }
    }
  } catch {
    // Network error fallback
  }
  return FALLBACK_BATCHES;
}

export async function getQuizzesApi(params?: {
  batch_id?: number;
  module_id?: number;
  status?: string;
  search?: string;
  page?: number;
  limit?: number;
}): Promise<{ quizzes: QuizItem[]; total: number; page: number; limit: number }> {
  let apiQuizzes: QuizItem[] = [];
  try {
    const query = new URLSearchParams();
    if (params?.batch_id) query.append("batch_id", String(params.batch_id));
    if (params?.module_id) query.append("module_id", String(params.module_id));
    if (params?.status) query.append("status", params.status);
    if (params?.search) query.append("search", params.search);
    if (params?.page) query.append("page", String(params.page));
    if (params?.limit) query.append("limit", String(params.limit));

    const res = await fetch(`${API_BASE}/quizzes?${query.toString()}`);
    if (res.ok) {
      const contentType = res.headers.get("content-type") || "";
      if (contentType.includes("application/json")) {
        const json = await res.json();
        if (json?.data?.quizzes) {
          apiQuizzes = json.data.quizzes;
        }
      }
    }
  } catch (error) {
    console.error("getQuizzesApi error:", error);
  }

  const localQuizzes = getLocalQuizzes();
  const mergedMap = new Map<number, QuizItem>();
  [...localQuizzes, ...apiQuizzes].forEach((q) => {
    const computedStatus = computeQuizStatus(q.start_at, q.end_at, q.raw_status || q.status);
    mergedMap.set(q.quiz_id, { ...q, status: computedStatus });
  });
  const merged = Array.from(mergedMap.values());

  let filtered = merged;
  if (params?.batch_id) {
    filtered = filtered.filter((q) => q.batch_id === params.batch_id);
  }
  if (params?.status && params.status !== "all") {
    filtered = filtered.filter((q) => q.status.toLowerCase() === params.status?.toLowerCase());
  }
  if (params?.search) {
    const s = params.search.toLowerCase();
    filtered = filtered.filter((q) => q.title.toLowerCase().includes(s) || q.batch_name.toLowerCase().includes(s));
  }

  return { quizzes: filtered, total: filtered.length, page: 1, limit: 10 };
}

export async function createQuizApi(payload: CreateQuizPayload): Promise<any> {
  const computedStatus = computeQuizStatus(payload.start_at, payload.end_at, payload.status);

  const localQuiz: QuizItem = {
    quiz_id: Date.now(),
    quiz_code: `QZ-2026-${String(Math.floor(Math.random() * 900) + 100)}`,
    title: payload.title,
    batch_id: payload.batch_id,
    batch_name: FALLBACK_BATCHES.find((b) => b.batch_id === payload.batch_id)?.batch_name || "Active Batch",
    module_id: payload.module_id || null,
    module_name: payload.module_id ? `Module ${payload.module_id}` : (payload.category === "final" ? "Final Assessment" : "General"),
    category: payload.category || "modular",
    questions_count: payload.question_ids?.length || payload.total_questions || 10,
    duration_mins: payload.duration_mins,
    start_at: payload.start_at,
    end_at: payload.end_at,
    status: computedStatus,
    raw_status: payload.status,
    total_marks: payload.total_marks,
    pass_marks: payload.pass_marks,
    selection_mode: payload.selection_mode,
    attempts_count: 0,
  };

  try {
    const res = await fetch(`${API_BASE}/quizzes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (res.ok) {
      const contentType = res.headers.get("content-type") || "";
      if (contentType.includes("application/json")) {
        const json = await res.json();
        if (json.success && json.data) {
          saveLocalQuiz({ ...localQuiz, quiz_id: json.data.quiz_id || localQuiz.quiz_id });
          return json.data;
        }
      }
    }
  } catch (err) {
    console.warn("createQuizApi network exception, creating locally:", err);
  }

  saveLocalQuiz(localQuiz);
  return localQuiz;
}

export async function rescheduleQuizApi(quizId: number, payload: ReschedulePayload): Promise<any> {
  const localQuizzes = getLocalQuizzes();
  const found = localQuizzes.find((q) => q.quiz_id === quizId);
  if (found) {
    found.start_at = payload.start_at;
    found.end_at = payload.end_at;
    found.status = computeQuizStatus(payload.start_at, payload.end_at, found.raw_status || found.status);
    saveLocalQuiz(found);
  }

  try {
    const res = await fetch(`${API_BASE}/quizzes/${quizId}/reschedule`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (res.ok) {
      const contentType = res.headers.get("content-type") || "";
      if (contentType.includes("application/json")) {
        const json = await res.json();
        if (json.success) return json.data;
      }
    }
  } catch (err) {
    console.warn("rescheduleQuizApi network exception:", err);
  }

  return found || { quiz_id: quizId, start_at: payload.start_at, end_at: payload.end_at };
}

export async function deleteQuizApi(quizId: number): Promise<{ affected_student_records: number }> {
  deleteLocalQuiz(quizId);
  try {
    const res = await fetch(`${API_BASE}/quizzes/${quizId}`, {
      method: "DELETE",
    });
    if (res.ok) {
      const contentType = res.headers.get("content-type") || "";
      if (contentType.includes("application/json")) {
        const json = await res.json();
        if (json.success) return json.data;
      }
    }
  } catch (err) {
    console.warn("deleteQuizApi network exception:", err);
  }

  return { affected_student_records: 0 };
}
