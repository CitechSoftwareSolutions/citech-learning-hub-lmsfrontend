import { API_BASE, authFetch } from "./auth-api";

export interface PaymentRecord {
  paymentId: number;
  amount: number | string;
  paymentMethod: string;
  transactionRef: string;
  status: "SUCCESS" | "COMPLETED" | "PENDING" | "FAILED" | "REFUNDED";
  paidAt: string;
}

export interface PaymentInstallmentRecord {
  installmentId: number;
  installmentNo: number;
  dueDate: string;
  amountDue: number | string;
  status: "PAID" | "UNPAID" | "OVERDUE";
  paymentId?: number | null;
  /** Set once an admin has extended the deadline: the due date it had before */
  originalDueDate?: string | null;
  extendedAt?: string | null;
  /** Internal note for admins ("agreed by phone"); never sent to the student */
  extensionNote?: string | null;
  plan?: {
    planId: number;
    planName: string;
    totalAmount: number | string;
    numInstallments: number;
  } | null;
}

export interface ExamEligibilityRecord {
  eligibilityId: number;
  examId: number;
  isEligible: boolean;
  method?: string;
  updatedAt?: string;
  exam?: {
    examId: number;
    title: string;
    examType: string;
    passMarks?: number;
    totalMarks?: number;
  };
}

export interface EnrollmentDetail {
  enrollmentId: number;
  batchId: number;
  /** The student's team in this course */
  team?: "ONLINE_INDIVIDUAL" | "ONLINE_GROUP" | "PHYSICAL_INDIVIDUAL" | "PHYSICAL_GROUP";
  accessStatus: "OPEN" | "CLOSED";
  status: "ACTIVE" | "SUSPENDED" | "COMPLETED";
  enrolledAt?: string;
  batch?: {
    batchId: number;
    batchName: string;
    startDate?: string | null;
    endDate?: string | null;
    capacity?: number;
    accessStatus?: "OPEN" | "CLOSED";
    status?: string;
    courseId?: number;
    course?: {
      courseId: number;
      courseName: string;
      description?: string | null;
      price?: string | number;
      durationWeeks?: number;
      currencyCode?: string;
      status?: string;
    };
  };
  payments?: PaymentRecord[];
  paymentInstallments?: PaymentInstallmentRecord[];
  /** What this student owes for the course (their offer price when it applies), from the server */
  priceDue?: number | string | null;
}

export interface StudentRecord {
  studentId: number;
  studentCode: string;
  dob?: string | null;
  address?: string | null;
  registrationSource?: "ADMIN_MANUAL" | "SELF_REGISTERED" | string | null;
  userId?: number;
  user: {
    userId: number;
    fullName: string;
    email: string;
    phone?: string | null;
    role: "STUDENT" | "ADMIN" | "INSTRUCTOR";
    profileImage?: string | null;
    status: "ACTIVE" | "INACTIVE" | "PENDING";
    createdAt?: string;
    updatedAt?: string;
  };
  enrollments?: EnrollmentDetail[];
  examEligibilities?: ExamEligibilityRecord[];
}

export interface StudentPagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface FetchStudentsParams {
  search?: string;
  status?: string;
  registrationSource?: string;
  courseId?: string | number;
  batchId?: string | number;
  /** Only students who are NOT enrolled in this batch */
  excludeBatchId?: string | number;
  page?: number;
  limit?: number;
}

export async function fetchStudents(params: FetchStudentsParams = {}) {
  const query = new URLSearchParams();
  if (params.search) query.set("search", params.search);
  if (params.status) query.set("status", params.status);
  if (params.registrationSource) query.set("registrationSource", params.registrationSource);
  if (params.courseId) query.set("courseId", String(params.courseId));
  if (params.batchId) query.set("batchId", String(params.batchId));
  if (params.excludeBatchId) query.set("excludeBatchId", String(params.excludeBatchId));
  if (params.page) query.set("page", String(params.page));
  if (params.limit) query.set("limit", String(params.limit || 10));
  query.set("_t", String(Date.now()));

  const res = await authFetch(`${API_BASE}/students?${query.toString()}`, {
    cache: "no-store",
    headers: {
      "Cache-Control": "no-cache, no-store, must-revalidate",
      Pragma: "no-cache",
    },
  });

  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to fetch student directory");
  }

  return {
    students: (json.data || []) as StudentRecord[],
    pagination: (json.pagination || {
      total: json.data?.length || 0,
      page: 1,
      limit: 10,
      totalPages: 1,
      hasNextPage: false,
      hasPrevPage: false,
    }) as StudentPagination,
  };
}

export interface CourseWithBatches {
  courseId: number;
  courseName: string;
  description?: string | null;
  price: string | number;
  currencyCode?: string | null;
  durationWeeks: number;
  status: string;
  deliveryOptions?: Array<{
    mode: "INDIVIDUAL" | "GROUP";
    price: number | string;
    isActive: boolean;
  }>;
  batches?: Array<{
    batchId: number;
    courseId: number;
    batchName: string;
    startDate?: string | null;
    endDate?: string | null;
    capacity: number;
    accessStatus: "OPEN" | "CLOSED";
    status: "ACTIVE" | "INACTIVE" | "COMPLETED";
  }>;
}

export interface CreateStudentPayload {
  fullName: string;
  email: string;
  password?: string;
  studentCode?: string;
  phone?: string;
  dob?: string;
  address?: string;
  country?: string;
  courseId?: number | string;
  batchId?: number | string;
  enrollmentType?: "INDIVIDUAL" | "BATCH";
  /** The student's team in the course (Online/Physical x Individual/Group) */
  team?: "ONLINE_INDIVIDUAL" | "ONLINE_GROUP" | "PHYSICAL_INDIVIDUAL" | "PHYSICAL_GROUP";
  startDate?: string;
  endDate?: string;
  paymentPlan?: {
    type: "FULL" | "INSTALLMENTS" | "CUSTOM" | "FREE";
    deadline?: string;
    applyScope?: "INDIVIDUAL" | "BATCH" | "COURSE";
    customAmount?: number | string;
    customNote?: string;
    installments?: Array<{
      id?: string;
      installmentNo: number;
      amount: number | string;
      dueDate: string;
      periodLabel?: string;
    }>;
  };
}

export async function fetchCoursesAndBatches(): Promise<CourseWithBatches[]> {
  const res = await authFetch(`${API_BASE}/courses`);

  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to fetch available courses");
  }

  return (json.data || []) as CourseWithBatches[];
}

export async function createStudent(payload: CreateStudentPayload) {
  const res = await authFetch(`${API_BASE}/students/register`, {
    method: "POST",
    body: JSON.stringify(payload),
  });

  const json = await res.json();
  if (!res.ok || json.success === false) {
    const error: any = new Error(json.message || "Failed to create student");
    error.errors = json.errors;
    throw error;
  }
  return json.data;
}

export async function updateStudent(
  id: number | string,
  payload: {
    fullName?: string;
    email?: string;
    phone?: string;
    dob?: string;
    address?: string;
    status?: string;
  }
) {
  const res = await authFetch(`${API_BASE}/students/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });

  const json = await res.json();
  if (!res.ok || json.success === false) {
    const error: any = new Error(json.message || "Failed to update student");
    error.errors = json.errors;
    throw error;
  }
  return json.data;
}

export async function fetchStudentById(id: number | string): Promise<StudentRecord> {
  const res = await authFetch(`${API_BASE}/students/${id}?_t=${Date.now()}`, {
    cache: "no-store",
    headers: {
      "Cache-Control": "no-cache, no-store, must-revalidate",
      Pragma: "no-cache",
    },
  });

  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || `Failed to fetch student details for ID ${id}`);
  }

  return json.data as StudentRecord;
}

export async function updateStudentEnrollmentAccess(
  studentId: number | string,
  batchId: number | string,
  payload: {
    accessStatus?: "OPEN" | "CLOSED";
    status?: "ACTIVE" | "SUSPENDED" | "COMPLETED";
    team?: "ONLINE_INDIVIDUAL" | "ONLINE_GROUP" | "PHYSICAL_INDIVIDUAL" | "PHYSICAL_GROUP";
  }
) {
  const res = await authFetch(`${API_BASE}/students/${studentId}/batches/${batchId}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });

  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to update enrollment access");
  }
  return json.data;
}

export async function assignStudentBatch(
  studentId: number | string,
  payload: { batchId: number | string; accessStatus?: "OPEN" | "CLOSED"; team?: "ONLINE_INDIVIDUAL" | "ONLINE_GROUP" | "PHYSICAL_INDIVIDUAL" | "PHYSICAL_GROUP" }
) {
  const res = await authFetch(`${API_BASE}/students/${studentId}/batches`, {
    method: "POST",
    body: JSON.stringify(payload),
  });

  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to assign batch");
  }
  return json.data;
}

export async function transferStudentBatch(
  studentId: number | string,
  payload: { fromBatchId: number | string; toBatchId: number | string }
) {
  const res = await authFetch(`${API_BASE}/students/${studentId}/batches/transfer`, {
    method: "POST",
    body: JSON.stringify(payload),
  });

  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to transfer student to new batch");
  }
  return json.data;
}

export async function removeStudentBatch(
  studentId: number | string,
  batchId: number | string
) {
  const res = await authFetch(`${API_BASE}/students/${studentId}/batches/${batchId}`, {
    method: "DELETE",
  });

  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to remove student from batch");
  }
  return json.data;
}

export async function deleteStudent(id: number | string) {
  const res = await authFetch(`${API_BASE}/students/${id}`, {
    method: "DELETE",
  });

  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to delete student");
  }
  return json;
}

export async function bulkDeleteStudents(studentIds: number[]) {
  const res = await authFetch(`${API_BASE}/students/bulk-delete`, {
    method: "POST",
    body: JSON.stringify({ studentIds }),
  });

  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to bulk delete students");
  }
  return json.data;
}

export async function bulkUpdateStudentStatus(studentIds: number[], status: string) {
  const res = await authFetch(`${API_BASE}/students/bulk-status`, {
    method: "POST",
    body: JSON.stringify({ studentIds, status }),
  });

  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to bulk update student status");
  }
  return json.data;
}

export async function fetchNextStudentCode(): Promise<string> {
  const res = await authFetch(`${API_BASE}/students/next-code`);
  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to fetch next student registration ID");
  }
  return json.data?.studentCode || "";
}


