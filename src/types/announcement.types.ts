/**
 * Admin announcements.
 *
 * An announcement is a Notification of type ANNOUNCEMENT. Students receive it
 * through notification recipients, which the existing bell icon already reads.
 * Students can only view: there is no reply or comment shape here by design.
 */

export type AudienceType = "ALL" | "COURSE" | "BATCH" | "STUDENT" | "PAYMENT_STATUS";

export type PaymentFilter = "OVERDUE" | "UNPAID";

export type AnnouncementAttachmentKind = "LINK" | "IMAGE" | "PDF" | "DOCUMENT";

export const AUDIENCE_TYPE_LABELS: Record<AudienceType, string> = {
  ALL: "All Students",
  COURSE: "Course",
  BATCH: "Batch",
  STUDENT: "Individual Student",
  PAYMENT_STATUS: "Payment Status",
};

export const PAYMENT_FILTER_LABELS: Record<PaymentFilter, string> = {
  OVERDUE: "Has an overdue installment",
  UNPAID: "Has an unpaid installment",
};

/** One audience rule. Several rules on an announcement union together. */
export interface AudienceRule {
  audienceType: AudienceType;
  /** courseId, batchId or studentId; omitted for ALL and PAYMENT_STATUS */
  targetId?: number;
  /** only set when audienceType is PAYMENT_STATUS */
  paymentFilter?: PaymentFilter;
}

/** An audience rule plus the display name used in the composer chips. */
export interface AudienceRuleWithLabel extends AudienceRule {
  label: string;
}

export interface AnnouncementAttachment {
  id: number;
  kind: AnnouncementAttachmentKind;
  fileName: string | null;
  fileSizeBytes: number | null;
  mimeType: string | null;
  /** Populated for LINK only; managed files are fetched via the download route. */
  url?: string | null;
  fileUrl?: string | null;
}

export interface AnnouncementAudienceRow {
  id: number;
  notificationId: number;
  audienceType: AudienceType;
  targetId: number | null;
  paymentFilter: string | null;
}

export interface Announcement {
  notificationId: number;
  title: string;
  message: string;
  createdAt: string;
  targetType?: string;
  creator?: { userId: number; fullName: string } | null;
  audiences?: AnnouncementAudienceRow[];
  attachments?: AnnouncementAttachment[];
  _count?: { recipients: number };
  /** Set when the announcement was also emailed; the counts fill in as the emails go out. */
  emailRequested?: boolean;
  emailSentCount?: number;
  emailFailedCount?: number;
  emailFinishedAt?: string | null;
  stats?: {
    recipientCount: number;
    readCount: number;
    unreadCount: number;
  };
}

export interface AnnouncementPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface AnnouncementFilters {
  page?: number;
  limit?: number;
  search?: string;
}

export interface CreateAnnouncementInput {
  title: string;
  message: string;
  audiences: AudienceRule[];
  /** External URLs attached to the announcement. */
  linkAttachments?: string[];
  /** Files uploaded with the announcement. */
  files?: File[];
  /** Also email the announcement to every recipient. */
  sendEmail?: boolean;
}

export interface CreateAnnouncementResult {
  notificationId: number;
  title: string;
  recipientCount: number;
  attachmentCount: number;
  emailRequested?: boolean;
}

export interface AudiencePreviewResult {
  recipientCount: number;
  audiences: AudienceRule[];
}

/** A student's own view of an announcement. Read-only. */
export interface StudentAnnouncement {
  notificationId: number;
  title: string;
  message: string;
  createdAt: string;
  createdBy: string | null;
  isRead: boolean;
  readAt: string | null;
  attachments: AnnouncementAttachment[];
}

export interface ApiListResponse<T> {
  success: boolean;
  message: string;
  data: T;
  pagination?: AnnouncementPagination;
}
