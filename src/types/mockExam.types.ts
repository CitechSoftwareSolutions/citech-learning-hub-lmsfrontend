import type { BookingPass } from "./eventPass.types";

/** Physical mock exams that candidates book a seat for (not question-bank mock exams) */

export type MockExamStatus = "DRAFT" | "PUBLISHED" | "CLOSED";
export type MockExamBookingStatus = "PENDING" | "PAID" | "FAILED";
export type MockExamBookingSource = "WEBSITE" | "LMS";

/** What students and the public see */
export interface PublicMockExam {
  mockExamId: number;
  title: string;
  description: string | null;
  /** ISO date-time of the exam's start */
  examDate: string;
  venue: string;
  price: number;
  currencyCode: string;
  totalSlots: number;
  bookedSlots: number;
  availableSlots: number;
  /** Published, upcoming and not full */
  isBookable: boolean;
  /** Backend path (no origin) of the poster image, or null */
  posterUrl: string | null;
}

export interface AdminMockExam extends PublicMockExam {
  status: MockExamStatus;
  /** Admin override: a published exam stays listed and bookable after its date */
  keepPublicAfterDate: boolean;
  /** Shown first on the website and in its home slideshow */
  isFeatured: boolean;
  /** When it ends; empty means 3 hours after the start. Guests' session links stop working 30 minutes later */
  endsAt: string | null;
  /** Has a join link, so it is held online and website guests get a personal session link */
  isOnline: boolean;
  /** Link to join an online mock exam. Guests only get it through their personal session link */
  joinUrl: string | null;
  whatsappGroupUrl?: string | null;
  /** Taken in the system: candidates answer the paper's questions through their session link */
  onlineExam: boolean;
  /** Time allowed once a candidate starts; empty means until the exam's end time */
  examDurationMins: number | null;
  passMarkPercent: number | null;
  /** Show a candidate the correct answers and explanations after they hand in */
  showAnswersAfter: boolean;
  paperQuestionCount: number;
  posterImageKey: string | null;
  createdAt: string;
  updatedAt: string;
  /** Only on the single-exam endpoint */
  bookingCounts?: Record<MockExamBookingStatus, number>;
}

export interface MockExamInput {
  title: string;
  description: string;
  examDate: string;
  venue: string;
  price: number;
  totalSlots: number;
  status?: MockExamStatus;
  keepPublicAfterDate?: boolean;
  isFeatured?: boolean;
  joinUrl?: string;
  whatsappGroupUrl?: string;
  /** Empty string clears it */
  endsAt?: string;
  onlineExam?: boolean;
  /** null clears it */
  examDurationMins?: number | null;
  passMarkPercent?: number | null;
  showAnswersAfter?: boolean;
}

/** Question types an online exam can use: they have options and one correct answer */
export type PaperQuestionType = "mcq" | "single_choice" | "matching" | "true_false";

export interface PaperQuestion {
  questionId: number;
  order: number;
  questionText: string;
  questionType: string;
  marks: number;
  moduleId: number | null;
  options: { optionId: number; optionText: string; isCorrect: boolean }[];
}

export interface ExamPaper {
  settings: {
    onlineExam: boolean;
    examDurationMins: number | null;
    passMarkPercent: number | null;
    showAnswersAfter: boolean;
  };
  totalQuestions: number;
  totalMarks: number;
  /** Once a candidate has started, the paper can no longer change */
  locked: boolean;
  questions: PaperQuestion[];
}

export interface GeneratePaperInput {
  courseId: number;
  moduleId?: number | null;
  category: "modular" | "final";
  questionTypes: PaperQuestionType[];
  count: number;
}

export type ExamSittingStatus = "NOT_STARTED" | "IN_PROGRESS" | "SUBMITTED";

export interface ExamResultRow {
  bookingId: number;
  slotNumber: number | null;
  firstName: string;
  lastName: string | null;
  email: string;
  source: MockExamBookingSource;
  status: ExamSittingStatus;
  startedAt: string | null;
  submittedAt: string | null;
  score: number | null;
  totalMarks: number | null;
  percentage: number | null;
  passed: boolean | null;
}

export interface ExamResults {
  passMarkPercent: number | null;
  summary: {
    candidates: number;
    notStarted: number;
    inProgress: number;
    submitted: number;
    passed: number;
    averagePercentage: number | null;
  };
  results: ExamResultRow[];
}

export interface AdminMockExamBooking {
  bookingId: number;
  reference: string;
  status: MockExamBookingStatus;
  source: MockExamBookingSource;
  studentId: number | null;
  studentCode: string | null;
  firstName: string;
  lastName: string | null;
  email: string;
  phone: string | null;
  amount: number;
  currencyCode: string;
  orderId: string | null;
  slotNumber: number | null;
  paidAt: string | null;
  emailSentAt: string | null;
  createdAt: string;
  pass: BookingPass;
}

/** A candidate's own booking */
export interface MockExamBooking {
  reference: string;
  status: MockExamBookingStatus;
  source: MockExamBookingSource;
  firstName: string;
  lastName: string | null;
  email: string;
  phone: string | null;
  amount: number;
  currencyCode: string;
  slotNumber: number | null;
  paidAt: string | null;
  createdAt: string;
  /** Link to join an online mock exam; present only once the seat is paid, for an LMS student */
  joinUrl?: string | null;
  exam?: PublicMockExam;
}

export interface BookingFormInput {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
}

export interface CheckoutSession {
  sessionId: string;
  checkoutScriptUrl: string;
  booking: MockExamBooking;
}
