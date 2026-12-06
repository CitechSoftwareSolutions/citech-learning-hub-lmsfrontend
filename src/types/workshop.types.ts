import type { BookingPass } from "./eventPass.types";

/** Workshops (online or in person) that candidates book a seat for */

export type WorkshopStatus = "DRAFT" | "PUBLISHED" | "CLOSED";
export type WorkshopBookingStatus = "PENDING" | "PAID" | "FAILED";
export type WorkshopBookingSource = "WEBSITE" | "LMS";

/** What students and the public see */
export interface PublicWorkshop {
  workshopId: number;
  title: string;
  description: string | null;
  /** ISO date-time of the workshop's start */
  startsAt: string;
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

export interface AdminWorkshop extends PublicWorkshop {
  status: WorkshopStatus;
  /** Admin override: a published workshop stays listed and bookable after its date */
  keepPublicAfterDate: boolean;
  /** Shown first on the website and in its home slideshow */
  isFeatured: boolean;
  /** When it ends; empty means 3 hours after the start. Guests' session links stop working 30 minutes later */
  endsAt: string | null;
  /** Has a join link, so it is held online and website guests get a personal session link */
  isOnline: boolean;
  /** Link to join an online workshop (admin only; candidates get it once their seat is confirmed) */
  joinUrl: string | null;
  whatsappGroupUrl?: string | null;
  /** Held in the built-in live classroom */
  liveRoomEnabled?: boolean;
  /** Lecturer who hosts the live classroom */
  hostInstructorId?: number | null;
  posterImageKey: string | null;
  createdAt: string;
  updatedAt: string;
  /** Only on the single-workshop endpoint */
  bookingCounts?: Record<WorkshopBookingStatus, number>;
}

export interface WorkshopInput {
  title: string;
  description: string;
  startsAt: string;
  venue: string;
  joinUrl?: string;
  whatsappGroupUrl?: string;
  /** Empty string clears it */
  endsAt?: string;
  price: number;
  totalSlots: number;
  status?: WorkshopStatus;
  keepPublicAfterDate?: boolean;
  isFeatured?: boolean;
  liveRoomEnabled?: boolean;
  hostInstructorId?: number | null;
}

export interface AdminWorkshopBooking {
  bookingId: number;
  reference: string;
  status: WorkshopBookingStatus;
  source: WorkshopBookingSource;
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
export interface WorkshopBooking {
  reference: string;
  status: WorkshopBookingStatus;
  /** The latest bank slip sent for it, if any */
  slip?: { status: "PENDING" | "APPROVED" | "REJECTED"; uploadedAt: string; reviewNote: string | null } | null;
  source: WorkshopBookingSource;
  firstName: string;
  lastName: string | null;
  email: string;
  phone: string | null;
  amount: number;
  currencyCode: string;
  slotNumber: number | null;
  paidAt: string | null;
  createdAt: string;
  /** Link to join an online workshop; present only once the seat is paid */
  joinUrl?: string | null;
  /** Paid seat in a live-classroom workshop: joined from the "Live Classes" page */
  liveRoom?: boolean;
  workshop?: PublicWorkshop;
}

export interface BookingFormInput {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
}

