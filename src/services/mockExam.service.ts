import { apiRequest, API_ORIGIN } from "./api";
import type {
  AdminMockExam,
  AdminMockExamBooking,
  BookingFormInput,
  ExamPaper,
  ExamResults,
  GeneratePaperInput,
  CheckoutSession,
  MockExamBooking,
  MockExamBookingStatus,
  MockExamInput,
  MockExamStatus,
  PublicMockExam,
} from "../types/mockExam.types";

interface Envelope<T> {
  success: boolean;
  message: string;
  data: T;
}

/** Absolute URL of an exam's poster image, or null */
export function posterSrc(exam: { posterUrl: string | null }): string | null {
  return exam.posterUrl ? `${API_ORIGIN}${exam.posterUrl}` : null;
}

// ── Admin ───────────────────────────────────────────────────────────────────

/** Calls GET /api/admin/mock-exams */
export async function getMockExams(status?: MockExamStatus): Promise<AdminMockExam[]> {
  const qs = status ? `?status=${status}` : "";
  const res = await apiRequest<Envelope<AdminMockExam[]>>(`/api/admin/mock-exams${qs}`);
  return res.data || [];
}

/** Calls GET /api/admin/mock-exams/:id */
export async function getMockExam(mockExamId: number): Promise<AdminMockExam> {
  const res = await apiRequest<Envelope<AdminMockExam>>(`/api/admin/mock-exams/${mockExamId}`);
  return res.data;
}

/** Calls POST /api/admin/mock-exams */
export async function createMockExam(input: MockExamInput): Promise<AdminMockExam> {
  const res = await apiRequest<Envelope<AdminMockExam>>("/api/admin/mock-exams", {
    method: "POST",
    body: JSON.stringify(input),
  });
  return res.data;
}

/** Calls PATCH /api/admin/mock-exams/:id */
export async function updateMockExam(mockExamId: number, input: Partial<MockExamInput>): Promise<AdminMockExam> {
  const res = await apiRequest<Envelope<AdminMockExam>>(`/api/admin/mock-exams/${mockExamId}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
  return res.data;
}

/** Calls POST /api/admin/mock-exams/:id/send-group-link */
export async function sendMockExamGroupLink(mockExamId: number): Promise<{ total: number; sent: number; failed: number }> {
  const res = await apiRequest<Envelope<{ total: number; sent: number; failed: number }>>(
    `/api/admin/mock-exams/${mockExamId}/send-group-link`,
    { method: "POST" }
  );
  return res.data;
}

/** Calls DELETE /api/admin/mock-exams/:id */
export async function deleteMockExam(mockExamId: number): Promise<void> {
  await apiRequest(`/api/admin/mock-exams/${mockExamId}`, { method: "DELETE" });
}

/** Calls PUT /api/admin/mock-exams/:id/poster (multipart field "poster") */
export async function uploadMockExamPoster(mockExamId: number, file: File): Promise<AdminMockExam> {
  const form = new FormData();
  form.append("poster", file);
  const res = await apiRequest<Envelope<AdminMockExam>>(`/api/admin/mock-exams/${mockExamId}/poster`, {
    method: "PUT",
    body: form,
  });
  return res.data;
}

/** Calls DELETE /api/admin/mock-exams/:id/poster */
export async function removeMockExamPoster(mockExamId: number): Promise<AdminMockExam> {
  const res = await apiRequest<Envelope<AdminMockExam>>(`/api/admin/mock-exams/${mockExamId}/poster`, {
    method: "DELETE",
  });
  return res.data;
}

/** Calls GET /api/admin/mock-exams/:id/bookings */
export async function getMockExamBookings(
  mockExamId: number,
  params: { status?: MockExamBookingStatus; search?: string } = {}
): Promise<AdminMockExamBooking[]> {
  const query = new URLSearchParams();
  if (params.status) query.append("status", params.status);
  if (params.search?.trim()) query.append("search", params.search.trim());
  const qs = query.toString();
  const res = await apiRequest<Envelope<AdminMockExamBooking[]>>(
    `/api/admin/mock-exams/${mockExamId}/bookings${qs ? `?${qs}` : ""}`
  );
  return res.data || [];
}

/** Calls POST /api/admin/mock-exams/:id/bookings/:bookingId/resend-confirmation */
export async function resendBookingConfirmation(mockExamId: number, bookingId: number): Promise<AdminMockExamBooking> {
  const res = await apiRequest<Envelope<AdminMockExamBooking>>(
    `/api/admin/mock-exams/${mockExamId}/bookings/${bookingId}/resend-confirmation`,
    { method: "POST" }
  );
  return res.data;
}

/** Calls POST /api/admin/mock-exams/:id/bookings/:bookingId/send-payment-link */
export async function sendBookingPaymentLink(mockExamId: number, bookingId: number): Promise<AdminMockExamBooking> {
  const res = await apiRequest<Envelope<AdminMockExamBooking>>(
    `/api/admin/mock-exams/${mockExamId}/bookings/${bookingId}/send-payment-link`,
    { method: "POST" }
  );
  return res.data;
}

/** Calls POST /api/admin/mock-exams/:id/bookings/:bookingId/deactivate-pass: switches a guest's session link off (it is kept) */
export async function deactivateBookingPass(mockExamId: number, bookingId: number): Promise<AdminMockExamBooking> {
  const res = await apiRequest<Envelope<AdminMockExamBooking>>(
    `/api/admin/mock-exams/${mockExamId}/bookings/${bookingId}/deactivate-pass`,
    { method: "POST" }
  );
  return res.data;
}

/** Calls POST /api/admin/mock-exams/:id/bookings/:bookingId/reactivate-pass: switches it back on */
export async function reactivateBookingPass(mockExamId: number, bookingId: number): Promise<AdminMockExamBooking> {
  const res = await apiRequest<Envelope<AdminMockExamBooking>>(
    `/api/admin/mock-exams/${mockExamId}/bookings/${bookingId}/reactivate-pass`,
    { method: "POST" }
  );
  return res.data;
}

// ── Online exam: the question paper and the results ────────────────────────

/** Calls GET /api/admin/mock-exams/:id/paper */
export async function getExamPaper(mockExamId: number): Promise<ExamPaper> {
  const res = await apiRequest<Envelope<ExamPaper>>(`/api/admin/mock-exams/${mockExamId}/paper`);
  return res.data;
}

/** Calls POST /api/admin/mock-exams/:id/paper/generate: picks the questions at random and replaces the paper */
export async function generateExamPaper(mockExamId: number, input: GeneratePaperInput): Promise<ExamPaper> {
  const res = await apiRequest<Envelope<ExamPaper>>(`/api/admin/mock-exams/${mockExamId}/paper/generate`, {
    method: "POST",
    body: JSON.stringify(input),
  });
  return res.data;
}

/** Calls DELETE /api/admin/mock-exams/:id/paper/questions/:questionId */
export async function removePaperQuestion(mockExamId: number, questionId: number): Promise<ExamPaper> {
  const res = await apiRequest<Envelope<ExamPaper>>(`/api/admin/mock-exams/${mockExamId}/paper/questions/${questionId}`, {
    method: "DELETE",
  });
  return res.data;
}

/** Calls GET /api/admin/mock-exams/:id/results */
export async function getExamResults(mockExamId: number): Promise<ExamResults> {
  const res = await apiRequest<Envelope<ExamResults>>(`/api/admin/mock-exams/${mockExamId}/results`);
  return res.data;
}

// ── Student ─────────────────────────────────────────────────────────────────

export interface StudentMockExams {
  exams: PublicMockExam[];
  /** Seats the student holds */
  myBookings: MockExamBooking[];
  /** Registrations still waiting for payment, one per exam */
  pendingBookings: MockExamBooking[];
}

/** Calls GET /api/student-mock-exams */
export async function getStudentMockExams(): Promise<StudentMockExams> {
  const res = await apiRequest<Envelope<StudentMockExams>>("/api/student-mock-exams");
  return { ...res.data, pendingBookings: res.data.pendingBookings ?? [] };
}

/** Calls POST /api/student-mock-exams/:id/bookings */
export async function createStudentBooking(mockExamId: number, form: BookingFormInput): Promise<MockExamBooking> {
  const res = await apiRequest<Envelope<MockExamBooking>>(`/api/student-mock-exams/${mockExamId}/bookings`, {
    method: "POST",
    body: JSON.stringify(form),
  });
  return res.data;
}

/** Calls POST /api/student-mock-exams/bookings/:reference/checkout */
export async function startStudentCheckout(reference: string, returnUrl: string): Promise<CheckoutSession> {
  const res = await apiRequest<Envelope<CheckoutSession>>(
    `/api/student-mock-exams/bookings/${encodeURIComponent(reference)}/checkout`,
    { method: "POST", body: JSON.stringify({ returnUrl }) }
  );
  return res.data;
}

/** Calls POST /api/student-mock-exams/bookings/:reference/verify */
export async function verifyStudentBooking(reference: string): Promise<MockExamBooking> {
  const res = await apiRequest<Envelope<MockExamBooking>>(
    `/api/student-mock-exams/bookings/${encodeURIComponent(reference)}/verify`,
    { method: "POST" }
  );
  return res.data;
}
