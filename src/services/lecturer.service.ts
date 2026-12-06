import { apiRequest } from "./api";
import type { LiveClass } from "./live.service";

interface Envelope<T> {
  success: boolean;
  data: T;
}

export interface LecturerBatch {
  batchId: number;
  batchName: string;
  courseId: number;
  courseName: string | null;
  status: string;
  startDate: string | null;
  endDate: string | null;
  studentCount: number;
  sessionCount: number;
  nextSession: { sessionId: number; title: string | null; scheduledStartAt: string; scheduledEndAt: string } | null;
}

export interface LecturerSession {
  sessionId: number;
  sessionNumber: number;
  title: string | null;
  scheduledStartAt: string;
  scheduledEndAt: string;
  status: "SCHEDULED" | "RESCHEDULED" | "CANCELLED" | "COMPLETED";
  liveState: "UPCOMING" | "OPEN" | "ENDED" | "CANCELLED";
  mode: "room" | "zoom";
  zoomUrl: string | null;
  actualStartAt: string | null;
  actualEndAt: string | null;
  joinedCount: number;
}

export interface LecturerStudent {
  studentId: number;
  studentCode: string;
  fullName: string;
  email: string;
  phone: string | null;
  enrollmentStatus: string;
  liveClassesJoined: number;
}

export interface LecturerBatchDetail extends Omit<LecturerBatch, "studentCount" | "sessionCount" | "nextSession"> {
  heldSessions: number;
  /** The course's modules: materials and recordings are filed under one */
  modules: { moduleId: number; moduleName: string }[];
  /** How many weeks the course runs */
  durationWeeks?: number | null;
  sessions: LecturerSession[];
  students: LecturerStudent[];
}

export interface LecturerOverview {
  lecturer: { fullName: string; email: string; phone: string | null; specialization: string | null };
  stats: { batches: number; activeBatches: number; students: number; classesThisWeek: number };
  nextClasses: LiveClass[];
}

export async function getLecturerOverview(): Promise<LecturerOverview> {
  return (await apiRequest<Envelope<LecturerOverview>>("/api/lecturer/overview")).data;
}

export async function getLecturerBatches(): Promise<LecturerBatch[]> {
  return (await apiRequest<Envelope<LecturerBatch[]>>("/api/lecturer/batches")).data || [];
}

export async function getLecturerBatch(batchId: number): Promise<LecturerBatchDetail> {
  return (await apiRequest<Envelope<LecturerBatchDetail>>(`/api/lecturer/batches/${batchId}`)).data;
}

export async function changeLecturerPassword(currentPassword: string, newPassword: string): Promise<void> {
  await apiRequest("/api/lecturer/password", {
    method: "PATCH",
    body: JSON.stringify({ currentPassword, newPassword }),
  });
}
