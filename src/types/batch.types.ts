export type BatchStatus = "ACTIVE" | "INACTIVE" | "COMPLETED";
export type AccessStatus = "OPEN" | "CLOSED";
export type EnrollmentStatus = "ACTIVE" | "SUSPENDED" | "COMPLETED";
export type BatchType = "CORE_THEORY" | "RAPID_REVISION";

export interface CourseSummary {
  courseId: number;
  courseName: string;
  price?: number | string;
  durationWeeks?: number;
  status?: string;
}

export interface Batch {
  batchId: number;
  courseId: number;
  batchName: string;
  batchType: BatchType | null;
  startDate: string | null;
  endDate: string | null;
  capacity: number;
  accessStatus: AccessStatus;
  status: BatchStatus;
  whatsappGroupUrl?: string | null;
  createdAt: string;
  course?: CourseSummary;
}

export interface BatchFilters {
  search?: string;
  courseId?: number | string;
  batchType?: BatchType | "";
  status?: BatchStatus | "";
  accessStatus?: AccessStatus | "";
  minCapacity?: number | string;
  maxCapacity?: number | string;
  startDateFrom?: string;
  startDateTo?: string;
  sortBy?: "createdAt" | "batchName" | "startDate" | "endDate" | "capacity" | "courseId";
  sortOrder?: "asc" | "desc";
}

export interface CreateBatchInput {
  courseId: number;
  batchName: string;
  batchType: BatchType;
  startDate?: string | null;
  endDate?: string | null;
  capacity: number;
  accessStatus?: AccessStatus;
  status?: BatchStatus;
  whatsappGroupUrl?: string;
}

export interface AssignStudentInput {
  /** The student's ID as shown across the admin portal, e.g. "STU-2026-0001" */
  studentCode: string;
  accessStatus?: AccessStatus;
  status?: EnrollmentStatus;
  /** The student's team in the course (Online/Physical x Individual/Group) */
  team?: "ONLINE_INDIVIDUAL" | "ONLINE_GROUP" | "PHYSICAL_INDIVIDUAL" | "PHYSICAL_GROUP";
}

export interface EnrollmentResult {
  enrollmentId: number;
  studentId: number;
  batchId: number;
  accessStatus: AccessStatus;
  status: EnrollmentStatus;
  enrolledAt: string;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}
