import { API_BASE, authFetch } from "./auth-api";

export interface SummaryMetrics {
  totalStudents: number;
  activeStudents: number;
  periodStudents?: number;
  totalCourses: number;
  activeCourses: number;
  totalBatches: number;
  activeBatches: number;
  totalEnrollments: number;
  activeEnrollments: number;
  periodEnrollments?: number;
  totalRevenue: number;
  periodRevenue?: number;
  periodPaymentsCount?: number;
  pendingPayments: number;
  overduePayments: number;
  overdueInstallmentsCount: number;
  pendingInstallmentsCount: number;
  totalMaterials: number;
  totalExams: number;
  totalAssignments: number;
  pendingGradingCount: number;
}

export interface ChartSeriesPoint {
  label: string;
  revenue: number;
  count: number;
  isoDate?: string;
}

export interface PaymentStatusBreakdown {
  paid: { amount: number; count: number; pct: number };
  pending: { amount: number; count: number; pct: number };
  overdue: { amount: number; count: number; pct: number };
  totalAmount: number;
}

export interface RevenueByCourseItem {
  courseId: number;
  courseName: string;
  price: number;
  studentCount: number;
  revenue: number;
}

export interface RevenueAnalytics {
  timeRange: string;
  totalPeriodRevenue: number;
  chartSeries: ChartSeriesPoint[];
  paymentStatusBreakdown: PaymentStatusBreakdown;
  revenueByCourse: RevenueByCourseItem[];
  /** This period's takings by where they came from: courses, workshops, mock exams */
  revenueBySource?: RevenueSourceItem[];
  /** What each workshop and mock exam has taken, all time */
  revenueByEvent?: RevenueByEventItem[];
}

export interface RevenueSourceItem {
  source: "COURSE" | "WORKSHOP" | "MOCK_EXAM";
  label: string;
  revenue: number;
  count: number;
}

export interface RevenueByEventItem {
  kind: "WORKSHOP" | "MOCK_EXAM";
  eventId: number;
  title: string;
  revenue: number;
  bookings: number;
}

export interface RecentPaymentItem {
  /** A workshop or mock exam booking has a text id */
  paymentId: number | string;
  /** Where the money came from; absent on older servers (a course payment) */
  source?: "COURSE" | "WORKSHOP" | "MOCK_EXAM";
  transactionRef: string;
  amount: number;
  paymentMethod: string;
  status: "SUCCESS" | "PENDING" | "FAILED";
  paidAt: string;
  student: {
    studentId: number | null;
    studentCode: string | null;
    fullName: string;
    email: string;
    profileImage?: string | null;
  };
  course: {
    courseId: number | null;
    courseName: string;
  };
  batch: {
    batchId: number | null;
    batchName: string;
  };
}

export interface OverdueInstallmentItem {
  installmentId: number;
  installmentNo: number;
  amountDue: number;
  dueDate: string;
  daysOverdue: number;
  studentName: string;
  studentPhone?: string | null;
  studentEmail?: string | null;
  courseName: string;
}

export interface DueSoonInstallmentItem {
  installmentId: number;
  installmentNo: number;
  amountDue: number;
  dueDate: string;
  studentName: string;
  courseName: string;
}

export interface PaymentAlerts {
  overdueInstallments: OverdueInstallmentItem[];
  dueSoonInstallments: DueSoonInstallmentItem[];
  totalOverdueCount: number;
  totalDueSoonCount: number;
}

export interface TrendingCourseItem {
  courseId: number;
  courseName: string;
  price: number;
  durationWeeks: number;
  status: string;
  totalEnrollments: number;
  activeEnrollments: number;
  activeBatchesCount: number;
  totalRevenue: number;
}

export interface BatchOverviewItem {
  batchId: number;
  batchName: string;
  batchType?: string | null;
  courseId: number;
  courseName: string;
  enrolledCount: number;
  capacity: number;
  capacityPct: number;
  isNearlyFull: boolean;
  isStartingSoon: boolean;
  startDate?: string | null;
  endDate?: string | null;
  accessStatus: string;
  status: string;
}

export interface UpcomingEventItem {
  id: string;
  type: "EXAM" | "ASSIGNMENT" | "BATCH_START" | "PAYMENT_DUE";
  title: string;
  courseName: string;
  batchName?: string;
  studentName?: string;
  date: string;
  endDate?: string | null;
  badgeText: string;
  details?: {
    durationMins?: number;
    totalMarks?: number;
    capacity?: number;
    amountDue?: number;
  };
}

export interface RecentActivityItem {
  id: string;
  activityType: string;
  title: string;
  description: string;
  timestamp: string;
  relativeTime: string;
  iconType: "USER" | "GRADUATION" | "PAYMENT" | "FILE" | "EXAM" | "CHECK";
}

export interface AttentionRequiredItem {
  id: string;
  type: string;
  severity: "CRITICAL" | "WARNING" | "INFO";
  title: string;
  description: string;
  actionLabel: string;
  actionHref: string;
  count: number;
}

export interface StudentTrendItem {
  month: string;
  newStudents: number;
  newEnrollments: number;
}

export interface AdminDashboardResponse {
  summaryMetrics: SummaryMetrics;
  revenueAnalytics: RevenueAnalytics;
  recentPayments: RecentPaymentItem[];
  paymentAlerts: PaymentAlerts;
  trendingCourses: TrendingCourseItem[];
  batchOverview: BatchOverviewItem[];
  upcomingEvents: UpcomingEventItem[];
  recentActivities: RecentActivityItem[];
  attentionRequired: AttentionRequiredItem[];
  studentEnrollmentTrend: StudentTrendItem[];
}

/**
 * Fetch complete admin dashboard data with time range filter
 */
export async function fetchAdminDashboardApi(
  timeRange: string = "month",
  courseId?: string | number,
  batchId?: string | number
): Promise<AdminDashboardResponse> {
  const params = new URLSearchParams();
  if (timeRange) params.set("timeRange", timeRange);
  if (courseId) params.set("courseId", String(courseId));
  if (batchId) params.set("batchId", String(batchId));
  params.set("_t", String(Date.now()));

  const res = await authFetch(`${API_BASE}/admin/dashboard?${params.toString()}`, {
    cache: "no-store",
    headers: {
      "Cache-Control": "no-cache, no-store, must-revalidate",
      Pragma: "no-cache"
    }
  });

  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to load admin dashboard data");
  }

  return json.data as AdminDashboardResponse;
}
