export type CourseStatus = "ACTIVE" | "INACTIVE" | "DRAFT";
/** Who a course is for; the website groups its courses by this */
export type CourseCategory = "AFTER_OL" | "AFTER_AL" | "PROFESSIONAL" | "UNDERGRADUATE" | "POSTGRADUATE";

export type DeliveryMode = "INDIVIDUAL" | "GROUP";

/** Where a course is attended. Each format carries its own Individual/Group prices. */
export type CourseFormat = "ONLINE" | "PHYSICAL";

export type CoursePaymentType = "FULL_PAYMENT" | "TWO_INSTALLMENTS" | "MONTHLY";

export type CourseSessionStatus = "SCHEDULED" | "RESCHEDULED" | "CANCELLED" | "COMPLETED";

export type ExamType = "MIDTERM" | "FINAL" | "QUIZ" | "MOCK";

export interface CourseDeliveryOption {
  deliveryOptionId?: number;
  courseId?: number;
  /** Absent on responses from before formats existed; treat as ONLINE */
  format?: CourseFormat;
  mode: DeliveryMode;
  price: number | string;
  isActive?: boolean;
}

/** A delivery option as sent to the API */
export interface DeliveryOptionInput {
  format: CourseFormat;
  mode: DeliveryMode;
  price: number;
  isActive?: boolean;
}

export interface CoursePaymentOption {
  paymentOptionId?: number;
  courseId?: number;
  paymentType: CoursePaymentType;
  isEnabled?: boolean;
}

export interface CourseSession {
  sessionId: number;
  batchId: number;
  sessionNumber: number;
  title: string | null;
  scheduledStartAt: string;
  scheduledEndAt: string;
  timezone: string;
  liveUrl: string | null;
  status: CourseSessionStatus;
  originalStartAt: string | null;
  originalEndAt: string | null;
  rescheduleReason: string | null;
  /** When the lecturer pressed Start / End class */
  actualStartAt?: string | null;
  actualEndAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface ExamItem {
  examId: number;
  batchId: number;
  title: string;
  examType: ExamType;
  startAt: string;
  endAt: string;
  durationMins?: number;
  totalMarks?: number;
  passMarks?: number;
  status?: string;
}

export interface BatchItem {
  batchId: number;
  batchName: string;
  batchType: "CORE_THEORY" | "RAPID_REVISION" | null;
  capacity: number;
  accessStatus?: "OPEN" | "CLOSED";
  status: "ACTIVE" | "INACTIVE" | "COMPLETED";
  startDate: string | null;
  endDate: string | null;
  courseSessions?: CourseSession[];
  exams?: ExamItem[];
}

export interface CourseModule {
  moduleId: number;
  courseId: number;
  moduleName: string;
  moduleOrder: number;
  description?: string | null;
  status: "ACTIVE" | "INACTIVE";
  bannerImageUrl?: string | null;
  curriculumText?: string | null;
  curriculumPdfUrl?: string | null;
}

export interface CreateModuleInput {
  moduleName: string;
  description?: string | null;
  status?: "ACTIVE" | "INACTIVE";
  curriculumText?: string | null;
}

export interface UpdateModuleInput {
  moduleName?: string;
  description?: string | null;
  status?: "ACTIVE" | "INACTIVE";
  curriculumText?: string | null;
}

export interface Course {
  courseId: number;
  courseName: string;
  /** Short reference used in batch names, e.g. PF */
  courseCode?: string | null;
  /** Null on courses created before categories existed */
  category?: CourseCategory | null;
  description: string | null;
  price: number | string;
  durationWeeks: number;
  status: CourseStatus;
  currencyCode?: string | null;
  /** Free courses have no prices or payment plans and are listed on the public free-courses page */
  isFree?: boolean;
  /** R2 key of the cover image; build its URL with getCourseCoverUrl */
  coverImageKey?: string | null;
  /** Where the physical classes are held; only set while the course offers the PHYSICAL format */
  physicalVenue?: string | null;
  /** Present on an update response when the venue changed and students were (or could not be) told */
  venueNotification?: VenueChangeNotification;
  /** Highlighted on the public website */
  isFeatured?: boolean;
  featuredAt?: string | null;
  /** The running or upcoming limited-time offer (at most one; empty when there is none) */
  offers?: CourseOfferRow[];
  createdAt: string;
  deliveryOptions?: CourseDeliveryOption[];
  paymentOptions?: CoursePaymentOption[];
  batches?: BatchItem[];
  modules?: CourseModule[];
  // Compatibility aliases
  course_id?: number;
  course_name?: string;
}

export interface CourseFilters {
  search?: string;
  status?: CourseStatus | "";
  minPrice?: number | string;
  maxPrice?: number | string;
  minDurationWeeks?: number | string;
  maxDurationWeeks?: number | string;
  sortBy?: "createdAt" | "courseName" | "price" | "durationWeeks";
  sortOrder?: "asc" | "desc";
}

export interface CreateCourseInput {
  courseCode?: string | null;
  category: CourseCategory;
  courseName: string;
  description?: string | null;
  price?: number;
  durationWeeks: number;
  status?: CourseStatus;
  currencyCode?: string | null;
  isFree?: boolean;
  physicalVenue?: string | null;
  deliveryOptions?: DeliveryOptionInput[];
  paymentOptions?: Array<{ paymentType: CoursePaymentType; isEnabled?: boolean } | CoursePaymentType>;
  /** Highlight the course on the public website */
  isFeatured?: boolean;
  /** Launch the course with a limited-time offer (saved together with the course) */
  offer?: CourseOfferInput;
  initialBatch?: {
    batchName: string;
    batchType: "CORE_THEORY" | "RAPID_REVISION";
    capacity?: number;
    accessStatus?: "OPEN" | "CLOSED";
    status?: "ACTIVE" | "INACTIVE";
    startDate?: string;
    endDate?: string;
    sessions?: Array<{
      sessionNumber: number;
      title: string;
      scheduledStartAt: string;
      scheduledEndAt: string;
      timezone?: string;
      liveUrl?: string | null;
    }>;
    exams?: Array<{
      title: string;
      examType: ExamType;
      startAt: string;
      endAt: string;
      totalMarks?: number;
      passMarks?: number;
    }>;
  };
  modules?: Array<{
    moduleName: string;
    description?: string | null;
    curriculumText?: string | null;
    status?: "ACTIVE" | "INACTIVE";
  }>;
}

// ==========================================
// FEATURED COURSES & LIMITED-TIME OFFERS
// ==========================================

/** Derived from the clock on the server: SCHEDULED (not started), RUNNING, ENDED (past its end or ended early) */
export type OfferStatus = "SCHEDULED" | "RUNNING" | "FULL" | "ENDED";
/** EARLY_BIRD runs until its end date; SEAT_LIMITED also stops once its seats are taken */
export type OfferType = "EARLY_BIRD" | "SEAT_LIMITED";

/** An offer as embedded in course list / detail responses (raw database row) */
export interface CourseOfferRow {
  offerId: number;
  courseId: number;
  label: string | null;
  startsAt: string;
  endsAt: string;
  cancelledAt: string | null;
  offerType?: OfferType;
  seatLimit?: number | null;
  fullPaymentOnly?: boolean;
  prices: Array<{ format: CourseFormat; mode: DeliveryMode; offerPrice: number | string }>;
}

/** An offer as returned by the offers endpoints */
export interface CourseOffer {
  offerId: number;
  courseId: number;
  label: string | null;
  startsAt: string;
  endsAt: string;
  cancelledAt: string | null;
  status: OfferStatus;
  offerType: OfferType;
  seatLimit: number | null;
  /** Students who paid at the offer price (seat-limited offers stop when this reaches seatLimit) */
  seatsTaken: number;
  /** Only students paying the whole fee at once get the offer price */
  fullPaymentOnly: boolean;
  /** Students who registered at this offer's prices */
  enrollmentCount: number;
  createdAt: string;
  prices: Array<{
    format: CourseFormat;
    mode: DeliveryMode;
    offerPrice: number;
    /** The course's main price for this format and mode */
    listPrice: number | null;
    savingPercent: number | null;
  }>;
}

/** Create, or edit a scheduled offer. A missing / past start means "start now". */
export interface CourseOfferInput {
  label?: string | null;
  startsAt?: string;
  endsAt: string;
  prices: Array<{ format: CourseFormat; mode: DeliveryMode; offerPrice: number }>;
  offerType?: OfferType;
  seatLimit?: number | null;
  fullPaymentOnly?: boolean;
}

/** A running offer can only change its label and end date */
export type RunningOfferUpdate = Pick<CourseOfferInput, "label" | "offerType" | "seatLimit" | "fullPaymentOnly"> & {
  endsAt?: string;
  prices?: CourseOfferInput["prices"];
};

export interface UpdateCourseInput {
  courseCode?: string | null;
  category?: CourseCategory;
  courseName?: string;
  description?: string | null;
  price?: number;
  durationWeeks?: number;
  status?: CourseStatus;
  currencyCode?: string | null;
  isFree?: boolean;
  physicalVenue?: string | null;
  deliveryOptions?: DeliveryOptionInput[];
  paymentOptions?: Array<{ paymentType: CoursePaymentType; isEnabled?: boolean } | CoursePaymentType>;
}

/** Outcome of the automatic notification sent when a physical venue changes */
export interface VenueChangeNotification {
  notified: boolean;
  recipientCount: number;
  notificationId?: number;
  /** Set when the venue was saved but students could not be told */
  error?: string;
}

/** Cover image changes made alongside a create or update */
export interface CourseCoverChange {
  /** New image to upload */
  file?: File | null;
  /** Remove the current image (ignored when a file is given) */
  remove?: boolean;
}

/** Copyable share details of a free course */
export interface FreeCourseShare {
  courseId: number;
  courseName: string;
  isPubliclyListed: boolean;
  shareLink: string;
  shareMessage: string;
}

export interface FreeCourseNotifyResult {
  notified: boolean;
  notificationId?: number;
  recipientCount: number;
  shareLink: string;
  shareMessage: string;
}

/** A free course as shown on the public, no-login page */
export interface PublicFreeCourse {
  courseId: number;
  courseName: string;
  description: string | null;
  durationWeeks: number;
  coverImageKey: string | null;
  createdAt: string;
  modules: Array<{
    moduleId: number;
    moduleName: string;
    moduleOrder: number;
    description: string | null;
    curriculumText: string | null;
  }>;
  upcomingSessions: Array<{
    sessionId: number;
    sessionNumber: number;
    title: string | null;
    scheduledStartAt: string;
    scheduledEndAt: string;
    timezone: string;
    status: CourseSessionStatus;
    batchName: string;
  }>;
}

export interface GenerateScheduleInput {
  startDate: string;
  academicWeeks: number;
  recurringDays: number[];
  startTime: string;
  endTime: string;
  timezone?: string;
  liveUrl?: string;
  /** The batch already has sessions: replace the ones that have not started */
  replaceUpcoming?: boolean;
}

export interface RescheduleSessionInput {
  scheduledStartAt: string;
  scheduledEndAt: string;
  rescheduleReason?: string;
}

export interface UpdateSessionInput {
  title?: string;
  liveUrl?: string | null;
}

export interface CreateExamInput {
  title: string;
  examType: ExamType;
  startAt: string;
  endAt: string;
  totalMarks: number;
  passMarks: number;
  durationMins?: number;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}
