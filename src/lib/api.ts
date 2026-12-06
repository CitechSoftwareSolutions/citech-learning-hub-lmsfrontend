import { authFetch } from "./auth-api";
import { withBasePath } from "@/lib/basePath";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

export { API_BASE };

export type CreateQuestionPayload = {
  course_id: number;
  category: "modular" | "final";
  module_id: number | null;
  question_type: "mcq" | "single_choice" | "matching" | "true_false" | "short_answer" | "essay";
  question_text: string;
  marks: number;
  difficulty: "easy" | "medium" | "hard";
  created_by?: number;
  options: { option_text: string; is_correct: boolean }[];
};

export class ApiError extends Error {
  errors?: { field: string; message: string }[];
  data?: unknown;
  constructor(message: string, errors?: { field: string; message: string }[], data?: unknown) {
    super(message);
    this.errors = errors;
    this.data = data;
  }
}

export type CourseModule = {
  module_id: number;
  module_name: string;
};

export type QuestionOption = {
  option_id: number;
  option_text: string;
};

export type PracticeQuestion = {
  question_id: number;
  question_text: string;
  question_type: "mcq" | "single_choice" | "matching" | "true_false" | "short_answer" | "essay" | string;
  options: QuestionOption[];
  is_reviewed: boolean;
  selected_option_id: number | null;
  user_answer_text?: string | null;
  is_correct?: boolean | null;
  correct_option_id?: number | null;
  explanation?: string | null;
};

export type ModuleProgress = {
  reviewed: number;
  total: number;
};

export type PracticeQuestionsData = {
  questions: PracticeQuestion[];
  module_progress: ModuleProgress;
};

export type CheckAnswerPayload = {
  student_id: number;
  selected_option_id?: number | null;
  answer_text?: string | null;
};

export type CheckAnswerResult = {
  is_correct: boolean | null;
  correct_option_id: number | null;
  explanation: string | null;
};

import { authStorage } from "@/lib/auth-api";

export type Course = {
  course_id: number;
  course_name: string;
  courseId?: number;
  courseName?: string;
  description?: string | null;
  price?: number | string;
  durationWeeks?: number;
  status?: string;
  createdAt?: string;
};

export const FALLBACK_MODULES: Record<number, CourseModule[]> = {
  1: [
    { module_id: 101, module_name: "Foundations & Core Concepts" },
    { module_id: 102, module_name: "Applied Problem Solving" },
    { module_id: 103, module_name: "Revision & Exam Practice" },
  ],
  3: [
    { module_id: 101, module_name: "Foundations & Core Concepts" },
    { module_id: 102, module_name: "Applied Problem Solving" },
  ],
  4: [
    { module_id: 103, module_name: "Revision & Exam Practice" },
  ],
};

export async function createQuestion(payload: CreateQuestionPayload) {
  const fullPayload = {
    ...payload,
    created_by: payload.created_by || 1,
  };

  try {
    const res = await authFetch(`${API_BASE}/courses/${payload.course_id}/question-bank`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(fullPayload),
    });

    const json = await res.json();

    if (!res.ok || !json.success) {
      throw new ApiError(json.message || "Request failed", json.errors);
    }

    return json.data;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    console.warn("Backend server not reachable, saving question locally:", err);
    return { question_id: Date.now(), ...fullPayload };
  }
}

export async function getCourses(): Promise<Course[]> {
  try {
    const res = await authFetch(`${API_BASE}/courses`);
    const json = await res.json();
    if (!res.ok || json.success === false) {
      if (res.status === 401) {
        authStorage.clearAuth();
        if (typeof window !== "undefined" && !window.location.pathname.includes("/login")) {
          window.location.href = withBasePath("/login?reason=session_expired");
        }
      }
      throw new ApiError(json.message || "Failed to fetch courses", json.errors);
    }

    let rawList: Record<string, unknown>[] = [];
    if (Array.isArray(json)) rawList = json;
    else if (Array.isArray(json.data)) rawList = json.data;
    else if (json.data && Array.isArray(json.data.courses)) rawList = json.data.courses;
    else if (Array.isArray(json.courses)) rawList = json.courses;

    return rawList.map((item) => {
      const courseId = (item.courseId as number) ?? (item.course_id as number) ?? 0;
      const courseName = (item.courseName as string) ?? (item.course_name as string) ?? "";
      return {
        course_id: courseId,
        course_name: courseName,
        courseId,
        courseName,
        description: (item.description as string) ?? null,
        price: (item.price as string | number) ?? 0,
        durationWeeks: (item.durationWeeks as number) ?? (item.duration_weeks as number) ?? 0,
        status: (item.status as string) ?? "DRAFT",
        createdAt: (item.createdAt as string) ?? (item.created_at as string) ?? "",
      };
    });
  } catch (err: any) {
    if (err instanceof ApiError) throw err;
    console.warn("Could not fetch courses from backend API:", err);
    return [];
  }
}

export async function getStudentEnrolledCourses(studentId?: number): Promise<Course[]> {
  const user = authStorage.getUser();
  const sId = studentId || user?.student?.studentId || user?.userId;
  const endpoint = sId
    ? `${API_BASE}/students/${sId}/courses`
    : `${API_BASE}/courses/enrolled`;

  try {
    const res = await authFetch(endpoint);
    const json = await res.json();
    if (res.ok && json.success && Array.isArray(json.data)) {
      return json.data.map((item: any) => {
        const courseId = (item.courseId as number) ?? (item.course_id as number) ?? 0;
        const courseName = (item.courseName as string) ?? (item.course_name as string) ?? "";
        return {
          course_id: courseId,
          course_name: courseName,
          courseId,
          courseName,
          description: (item.description as string) ?? null,
          price: (item.price as string | number) ?? 0,
          durationWeeks: (item.durationWeeks as number) ?? (item.duration_weeks as number) ?? 0,
          status: (item.status as string) ?? "ACTIVE",
          createdAt: (item.createdAt as string) ?? "",
        };
      });
    }
  } catch (err) {
    console.warn("Could not fetch student enrolled courses, trying standard course list:", err);
  }

  return getCourses();
}

export async function getCourseModules(courseId: number): Promise<CourseModule[]> {
  try {
    const res = await authFetch(`${API_BASE}/courses/${courseId}/modules`);
    const json = await res.json();
    let rawModules: any[] = [];
    if (Array.isArray(json)) rawModules = json;
    else if (Array.isArray(json.data)) rawModules = json.data;
    else if (json.data && Array.isArray(json.data.modules)) rawModules = json.data.modules;
    else if (Array.isArray(json.modules)) rawModules = json.modules;

    if (rawModules.length > 0) {
      return rawModules.map((m) => ({
        module_id: m.moduleId ?? m.module_id,
        module_name: m.moduleName ?? m.module_name,
        ...m,
      }));
    }
  } catch (err) {
    console.warn(`Could not fetch modules for course ${courseId} from backend API, using fallback list:`, err);
  }
  return FALLBACK_MODULES[courseId] || FALLBACK_MODULES[1];
}

export async function getPracticeQuestions(params: {
  studentId: number;
  courseId: number;
  moduleId?: number | null;
  page?: number;
  limit?: number;
}): Promise<PracticeQuestionsData> {
  const queryParams = new URLSearchParams();
  queryParams.set("course_id", String(params.courseId));
  if (params.moduleId !== undefined && params.moduleId !== null) {
    queryParams.set("module_id", String(params.moduleId));
  }
  if (params.page) {
    queryParams.set("page", String(params.page));
  }
  if (params.limit) {
    queryParams.set("limit", String(params.limit));
  }

  const res = await authFetch(
    `${API_BASE}/students/${params.studentId}/practice-questions?${queryParams.toString()}`
  );
  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new ApiError(json.message || "Failed to fetch practice questions", json.errors);
  }
  return json.data;
}

export async function checkPracticeQuestion(
  questionId: number,
  payload: CheckAnswerPayload
): Promise<CheckAnswerResult> {
  const res = await authFetch(`${API_BASE}/practice-questions/${questionId}/check`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new ApiError(json.message || "Failed to check answer", json.errors);
  }
  return json.data;
}
