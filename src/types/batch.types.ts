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
  /** The schedule students choose when registering, e.g. "Weekends" */
  scheduleLabel?: string | null;
  /** When the batch meets, e.g. "Saturday 9:00-12:00" */
  scheduleDetails?: string | null;
  createdAt: string;
  course?: CourseSummary;
  /** Students taking a place in the batch (active or suspended) */
  _count?: { enrollments: number };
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
  scheduleLabel?: string;
  scheduleDetails?: string;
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

export type StudentTeamValue = "ONLINE_INDIVIDUAL" | "ONLINE_GROUP" | "PHYSICAL_INDIVIDUAL" | "PHYSICAL_GROUP";

/** A student in a batch, as the batch drawer lists them */
export interface BatchStudent {
  enrollmentId: number;
  enrolledAt: string;
  status: EnrollmentStatus;
  accessStatus: AccessStatus;
  team: StudentTeamValue;
  studentId: number;
  studentCode: string;
  fullName: string;
  email: string;
  phone: string | null;
  accountStatus: string;
  /** Has payments in this batch: cannot be removed, only moved or suspended */
  hasPayments: boolean;
}

export interface UpdateBatchStudentInput {
  status?: EnrollmentStatus;
  accessStatus?: AccessStatus;
  team?: StudentTeamValue;
  /** Move the student to this batch (same course) */
  targetBatchId?: number;
}
