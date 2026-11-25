import { apiRequest, API_ORIGIN } from "./api";
import type {
  AdminWorkshop,
  AdminWorkshopBooking,
  BookingFormInput,
  CheckoutSession,
  WorkshopBooking,
  WorkshopBookingStatus,
  WorkshopInput,
  WorkshopStatus,
  PublicWorkshop,
} from "../types/workshop.types";

interface Envelope<T> {
  success: boolean;
  message: string;
  data: T;
}

/** Absolute URL of a workshop's poster image, or null */
export function posterSrc(workshop: { posterUrl: string | null }): string | null {
  return workshop.posterUrl ? `${API_ORIGIN}${workshop.posterUrl}` : null;
}

// ── Admin ───────────────────────────────────────────────────────────────────

/** Calls GET /api/admin/workshops */
export async function getWorkshops(status?: WorkshopStatus): Promise<AdminWorkshop[]> {
  const qs = status ? `?status=${status}` : "";
  const res = await apiRequest<Envelope<AdminWorkshop[]>>(`/api/admin/workshops${qs}`);
  return res.data || [];
}

/** Calls GET /api/admin/workshops/:id */
export async function getWorkshop(workshopId: number): Promise<AdminWorkshop> {
  const res = await apiRequest<Envelope<AdminWorkshop>>(`/api/admin/workshops/${workshopId}`);
  return res.data;
}

/** Calls POST /api/admin/workshops */
export async function createWorkshop(input: WorkshopInput): Promise<AdminWorkshop> {
  const res = await apiRequest<Envelope<AdminWorkshop>>("/api/admin/workshops", {
    method: "POST",
    body: JSON.stringify(input),
  });
  return res.data;
}

/** Calls PATCH /api/admin/workshops/:id */
export async function updateWorkshop(workshopId: number, input: Partial<WorkshopInput>): Promise<AdminWorkshop> {
  const res = await apiRequest<Envelope<AdminWorkshop>>(`/api/admin/workshops/${workshopId}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
  return res.data;
}

/** Calls POST /api/admin/workshops/:id/send-group-link */
export async function sendWorkshopGroupLink(workshopId: number): Promise<{ total: number; sent: number; failed: number }> {
  const res = await apiRequest<Envelope<{ total: number; sent: number; failed: number }>>(
    `/api/admin/workshops/${workshopId}/send-group-link`,
    { method: "POST" }
  );
  return res.data;
}

/** Calls DELETE /api/admin/workshops/:id */
export async function deleteWorkshop(workshopId: number): Promise<void> {
  await apiRequest(`/api/admin/workshops/${workshopId}`, { method: "DELETE" });
}

/** Calls PUT /api/admin/workshops/:id/poster (multipart field "poster") */
export async function uploadWorkshopPoster(workshopId: number, file: File): Promise<AdminWorkshop> {
  const form = new FormData();
  form.append("poster", file);
  const res = await apiRequest<Envelope<AdminWorkshop>>(`/api/admin/workshops/${workshopId}/poster`, {
    method: "PUT",
    body: form,
  });
  return res.data;
}

/** Calls DELETE /api/admin/workshops/:id/poster */
export async function removeWorkshopPoster(workshopId: number): Promise<AdminWorkshop> {
  const res = await apiRequest<Envelope<AdminWorkshop>>(`/api/admin/workshops/${workshopId}/poster`, {
    method: "DELETE",
  });
  return res.data;
}

/** Calls GET /api/admin/workshops/:id/bookings */
export async function getWorkshopBookings(
  workshopId: number,
  params: { status?: WorkshopBookingStatus; search?: string } = {}
): Promise<AdminWorkshopBooking[]> {
  const query = new URLSearchParams();
  if (params.status) query.append("status", params.status);
  if (params.search?.trim()) query.append("search", params.search.trim());
  const qs = query.toString();
  const res = await apiRequest<Envelope<AdminWorkshopBooking[]>>(
    `/api/admin/workshops/${workshopId}/bookings${qs ? `?${qs}` : ""}`
  );
  return res.data || [];
}

/** Calls POST /api/admin/workshops/:id/bookings/:bookingId/resend-confirmation */
export async function resendBookingConfirmation(workshopId: number, bookingId: number): Promise<AdminWorkshopBooking> {
  const res = await apiRequest<Envelope<AdminWorkshopBooking>>(
    `/api/admin/workshops/${workshopId}/bookings/${bookingId}/resend-confirmation`,
    { method: "POST" }
  );
  return res.data;
}

/** Calls POST /api/admin/workshops/:id/bookings/:bookingId/send-payment-link */
export async function sendBookingPaymentLink(workshopId: number, bookingId: number): Promise<AdminWorkshopBooking> {
  const res = await apiRequest<Envelope<AdminWorkshopBooking>>(
    `/api/admin/workshops/${workshopId}/bookings/${bookingId}/send-payment-link`,
    { method: "POST" }
  );
  return res.data;
}

/** Calls POST /api/admin/workshops/:id/bookings/:bookingId/deactivate-pass: switches a guest's session link off (it is kept) */
export async function deactivateBookingPass(workshopId: number, bookingId: number): Promise<AdminWorkshopBooking> {
  const res = await apiRequest<Envelope<AdminWorkshopBooking>>(
    `/api/admin/workshops/${workshopId}/bookings/${bookingId}/deactivate-pass`,
    { method: "POST" }
  );
  return res.data;
}

/** Calls POST /api/admin/workshops/:id/bookings/:bookingId/reactivate-pass: switches it back on */
export async function reactivateBookingPass(workshopId: number, bookingId: number): Promise<AdminWorkshopBooking> {
  const res = await apiRequest<Envelope<AdminWorkshopBooking>>(
    `/api/admin/workshops/${workshopId}/bookings/${bookingId}/reactivate-pass`,
    { method: "POST" }
  );
  return res.data;
}

// ── Student ─────────────────────────────────────────────────────────────────

export interface StudentWorkshops {
  workshops: PublicWorkshop[];
  /** Seats the student holds */
  myBookings: WorkshopBooking[];
  /** Registrations still waiting for payment, one per workshop */
  pendingBookings: WorkshopBooking[];
}

/** Calls GET /api/student-workshops */
export async function getStudentWorkshops(): Promise<StudentWorkshops> {
  const res = await apiRequest<Envelope<StudentWorkshops>>("/api/student-workshops");
  return { ...res.data, pendingBookings: res.data.pendingBookings ?? [] };
}

/** Calls POST /api/student-workshops/:id/bookings */
export async function createStudentBooking(workshopId: number, form: BookingFormInput): Promise<WorkshopBooking> {
  const res = await apiRequest<Envelope<WorkshopBooking>>(`/api/student-workshops/${workshopId}/bookings`, {
    method: "POST",
    body: JSON.stringify(form),
  });
  return res.data;
}

/** Calls POST /api/student-workshops/bookings/:reference/checkout */
export async function startStudentCheckout(reference: string, returnUrl: string): Promise<CheckoutSession> {
  const res = await apiRequest<Envelope<CheckoutSession>>(
    `/api/student-workshops/bookings/${encodeURIComponent(reference)}/checkout`,
    { method: "POST", body: JSON.stringify({ returnUrl }) }
  );
  return res.data;
}

/** Calls POST /api/student-workshops/bookings/:reference/verify */
export async function verifyStudentBooking(reference: string): Promise<WorkshopBooking> {
  const res = await apiRequest<Envelope<WorkshopBooking>>(
    `/api/student-workshops/bookings/${encodeURIComponent(reference)}/verify`,
    { method: "POST" }
  );
  return res.data;
}
