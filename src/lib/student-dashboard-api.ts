import { API_BASE, authFetch } from "./auth-api";

export interface StudentProfile {
  studentId: number;
  studentCode: string;
  fullName: string;
  email: string;
  phone?: string | null;
  profileImage?: string | null;
  address?: string | null;
  dob?: string | null;
  status: string;
  registrationSource?: string;
}

export interface SummaryMetrics {
  enrolledCoursesCount: number;
  overallProgressPct: number;
  upcomingTasksCount: number;
  paymentStatus: "PAID" | "DUE_SOON" | "OVERDUE" | "PENDING" | "NONE";
  nextPaymentAmount: number;
  nextPaymentDueDate?: string | null;
  unreadNotificationCount: number;
}

export interface ContinueLearningItem {
  materialId: number;
  materialTitle: string;
  moduleId?: number | null;
  moduleName: string;
  courseId?: number;
  courseName: string;
  batchName?: string;
  durationSecs: number;
  watchedSecs: number;
  isCompleted: boolean;
  lastAccessed?: string | null;
}

export interface DashboardCourse {
  enrollmentId: number;
  accessStatus: "OPEN" | "CLOSED";
  status: "ACTIVE" | "COMPLETED" | "SUSPENDED";
  enrolledAt?: string;
  courseId: number;
  courseName: string;
  description: string;
  durationWeeks: number;
  price: number;
  isFree?: boolean;
  /** R2 key of the course cover; build its URL with getCourseCoverUrl */
  coverImageKey?: string | null;
  /** Where the course's physical classes are held, if it has any */
  physicalVenue?: string | null;
  batchId: number;
  batchName: string;
  batchType: string;
  startDate?: string | null;
  endDate?: string | null;
  totalMaterials: number;
  completedMaterials: number;
  progressPct: number;
  nextMaterial?: {
    materialId: number;
    title: string;
    moduleName: string;
    durationSecs: number;
  } | null;
}

export interface DashboardUpcomingAssignment {
  assignmentId: number;
  title: string;
  description?: string | null;
  deadlineAt: string;
  totalMarks: number;
  courseName: string;
  batchName: string;
  moduleName: string;
  isSubmitted: boolean;
  submittedAt?: string | null;
  grade?: number | null;
  submissionStatus: "PENDING" | "SUBMITTED" | "GRADED" | "LATE";
}

export interface DashboardUpcomingExam {
  examId: number;
  title: string;
  examType: string;
  totalMarks: number;
  passMarks: number;
  durationMins: number;
  startAt: string;
  endAt: string;
  courseName: string;
  batchName: string;
  moduleName: string;
  isEligible: boolean;
  attemptStatus: "NOT_ATTEMPTED" | "IN_PROGRESS" | "SUBMITTED" | "GRADED";
  score?: number | null;
}

export interface DashboardInstallment {
  installmentId: number;
  installmentNo: number;
  dueDate: string;
  amountDue: number;
  status: "PAID" | "UNPAID" | "OVERDUE";
  planName: string;
  courseName: string;
}

export interface DashboardPaymentAlert {
  type: "OVERDUE" | "DUE_SOON";
  message: string;
  amount: number;
  dueDate: string;
}

export interface DashboardPaymentSummary {
  totalAmount: number;
  paidAmount: number;
  remainingAmount: number;
  paymentStatus: "PAID" | "DUE_SOON" | "OVERDUE" | "PENDING" | "NONE";
  nextInstallment?: {
    installmentId: number;
    installmentNo: number;
    dueDate: string;
    amountDue: number;
    status: string;
    courseName: string;
  } | null;
  alert?: DashboardPaymentAlert | null;
  allInstallments: DashboardInstallment[];
}

export interface DashboardAttendance {
  attendanceRate: number;
  attendedSessions: number;
  totalSessions: number;
}

export interface DashboardResult {
  id: string;
  type: "EXAM" | "ASSIGNMENT";
  title: string;
  courseName: string;
  score?: number | null;
  totalMarks?: number;
  isPassed: boolean;
  status: string;
  date: string;
}

export interface DashboardNotification {
  id: number;
  recipientId: number;
  title: string;
  message: string;
  notifType: string;
  targetType?: string;
  isRead: boolean;
  createdAt: string;
}

export interface StudentDashboardResponse {
  studentProfile: StudentProfile;
  summaryMetrics: SummaryMetrics;
  continueLearning?: ContinueLearningItem | null;
  courses: DashboardCourse[];
  upcomingAssignments: DashboardUpcomingAssignment[];
  upcomingExams: DashboardUpcomingExam[];
  paymentSummary: DashboardPaymentSummary;
  attendance: DashboardAttendance;
  recentResults: DashboardResult[];
  notifications: DashboardNotification[];
  unreadNotificationCount: number;
}

/**
 * Fetch authenticated student's dashboard payload
 */
export async function fetchStudentDashboardApi(): Promise<StudentDashboardResponse> {
  const res = await authFetch(`${API_BASE}/students/dashboard?_t=${Date.now()}`, {
    cache: "no-store",
    headers: {
      "Cache-Control": "no-cache, no-store, must-revalidate",
      Pragma: "no-cache",
    },
  });

  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to load student dashboard");
  }

  return json.data as StudentDashboardResponse;
}

/**
 * Mark a single notification as read
 */
export async function markNotificationReadApi(notificationId: number | string): Promise<void> {
  const res = await authFetch(`${API_BASE}/students/notifications/${notificationId}/read`, {
    method: "PATCH",
  });

  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to update notification");
  }
}

/**
 * Mark all notifications as read
 */
export async function markAllNotificationsReadApi(): Promise<void> {
  const res = await authFetch(`${API_BASE}/students/notifications/mark-all-read`, {
    method: "POST",
  });

  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to update notifications");
  }
}
