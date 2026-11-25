import {
  Announcement,
  AnnouncementFilters,
  AudienceRule,
  AudiencePreviewResult,
  CreateAnnouncementInput,
  CreateAnnouncementResult,
  AnnouncementPagination,
  StudentAnnouncement,
  ApiListResponse,
} from "../types/announcement.types";
import { apiRequest, API_ORIGIN } from "./api";

/**
 * Paginated list of sent announcements (admin).
 * Calls GET /api/announcements
 */
export async function getAnnouncements(
  filters: AnnouncementFilters = {}
): Promise<{ data: Announcement[]; pagination: AnnouncementPagination }> {
  const params = new URLSearchParams();

  if (filters.page) params.append("page", filters.page.toString());
  if (filters.limit) params.append("limit", filters.limit.toString());
  if (filters.search) params.append("search", filters.search);

  const queryString = params.toString() ? `?${params.toString()}` : "";
  const response = await apiRequest<ApiListResponse<Announcement[]>>(
    `/api/announcements${queryString}`
  );

  return {
    data: response.data || [],
    pagination: response.pagination || {
      page: filters.page || 1,
      limit: filters.limit || 20,
      total: response.data ? response.data.length : 0,
      totalPages: 1,
    },
  };
}

/**
 * One announcement with delivery and read statistics (admin).
 * Calls GET /api/announcements/:notificationId
 */
export async function getAnnouncementById(notificationId: number): Promise<Announcement> {
  const response = await apiRequest<ApiListResponse<Announcement>>(
    `/api/announcements/${notificationId}`
  );
  return response.data;
}

/**
 * How many students a set of audience rules would reach, without sending.
 * Calls POST /api/announcements/preview-audience
 */
export async function previewAudience(
  audiences: AudienceRule[]
): Promise<AudiencePreviewResult> {
  const response = await apiRequest<ApiListResponse<AudiencePreviewResult>>(
    "/api/announcements/preview-audience",
    {
      method: "POST",
      body: JSON.stringify({ audiences }),
    }
  );
  return response.data;
}

/**
 * Create and deliver an announcement.
 *
 * Sent as multipart so files ride along with the heading, body and audience.
 * Audience rules and link attachments are JSON-encoded because multipart
 * carries only strings.
 *
 * Calls POST /api/announcements
 */
export async function createAnnouncement(
  input: CreateAnnouncementInput
): Promise<CreateAnnouncementResult> {
  const formData = new FormData();

  formData.append("title", input.title);
  formData.append("message", input.message);
  formData.append("audiences", JSON.stringify(input.audiences));

  if (input.sendEmail) formData.append("sendEmail", "true");

  if (input.linkAttachments && input.linkAttachments.length > 0) {
    formData.append("linkAttachments", JSON.stringify(input.linkAttachments));
  }

  (input.files || []).forEach((file, index) => {
    formData.append(`file_${index}`, file);
  });

  const response = await apiRequest<ApiListResponse<CreateAnnouncementResult>>(
    "/api/announcements",
    {
      method: "POST",
      body: formData,
    }
  );

  return response.data;
}

/**
 * Delete an announcement and everything it delivered.
 * Calls DELETE /api/announcements/:notificationId
 */
export async function deleteAnnouncement(notificationId: number): Promise<void> {
  await apiRequest<ApiListResponse<unknown>>(`/api/announcements/${notificationId}`, {
    method: "DELETE",
  });
}

/**
 * The announcements delivered to the signed-in student. Read-only.
 * Calls GET /api/students/announcements
 */
export async function getMyAnnouncements(
  page = 1,
  limit = 20
): Promise<{ data: StudentAnnouncement[]; pagination: AnnouncementPagination }> {
  const response = await apiRequest<ApiListResponse<StudentAnnouncement[]>>(
    `/api/students/announcements?page=${page}&limit=${limit}`
  );

  return {
    data: response.data || [],
    pagination: response.pagination || {
      page,
      limit,
      total: response.data ? response.data.length : 0,
      totalPages: 1,
    },
  };
}

/**
 * Build the authorized download URL for an announcement attachment.
 *
 * The endpoint answers with a 302 to a short-lived presigned URL, so the link
 * must not be cached or shared.
 */
export function getAttachmentDownloadUrl(
  notificationId: number,
  attachmentId: number
): string {
  return `${API_ORIGIN}/api/announcements/${notificationId}/attachments/${attachmentId}`;
}
