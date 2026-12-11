import { apiRequest } from "./api";

interface Envelope<T> {
  success: boolean;
  message?: string;
  data: T;
}

export type LiveKind = "course-session" | "workshop";
export type LiveState = "UPCOMING" | "OPEN" | "ENDED" | "CANCELLED";

export interface LiveClass {
  kind: LiveKind;
  id: number;
  title: string;
  subtitle: string;
  startsAt: string;
  endsAt: string;
  /** When this person can enter: 60 min before the start for hosts, 30 min for everyone else */
  opensAt: string;
  state: LiveState;
  isHost: boolean;
  /** "zoom": held on Zoom (students get the link in WhatsApp); "room": the LMS classroom */
  mode: "room" | "zoom";
  hostName?: string | null;
  /** Course classes: the Zoom link (hosts only) and when the lecturer pressed Start / End */
  zoomUrl?: string | null;
  actualStartAt?: string | null;
  actualEndAt?: string | null;
  startOpensAt?: string;
}

export interface ClassTimes {
  sessionId: number;
  mode: "room" | "zoom";
  zoomUrl: string | null;
  actualStartAt: string | null;
  actualEndAt: string | null;
}

export interface LiveJoin extends LiveClass {
  roomUrl: string | null;
  token: string | null;
}

export interface LiveJoinRecord {
  displayName: string;
  isHost: boolean;
  firstJoinedAt: string;
  joinCount: number;
}

export interface Lecturer {
  instructorId: number;
  userId: number;
  fullName: string;
  email: string;
  phone: string | null;
  status: "ACTIVE" | "INACTIVE" | "PENDING";
  specialization: string | null;
  /** Courses taught as a whole (chosen on the course form) */
  courses: { courseId: number; courseName: string }[];
  batches: { batchId: number; batchName: string; courseName: string | null }[];
  /** How the lecturer is paid today */
  currentRate?: import("./lecturerPay.service").PayRate | null;
}

export interface LiveBatch {
  batchId: number;
  batchName: string;
  courseId: number;
  courseName: string | null;
  status: string;
  startDate: string | null;
  endDate: string | null;
  sessionCount: number;
  studentCount: number;
  lecturers: { instructorId: number; fullName: string }[];
}

// ── Everyone ───────────────────────────────────────────────────────────────

export async function getLiveStatus(): Promise<{ configured: boolean }> {
  return (await apiRequest<Envelope<{ configured: boolean }>>("/api/live/status")).data;
}

export async function getMyLiveClasses(): Promise<LiveClass[]> {
  return (await apiRequest<Envelope<LiveClass[]>>("/api/live/my-classes")).data || [];
}

export async function joinLiveClass(kind: LiveKind, id: number): Promise<LiveJoin> {
  return (await apiRequest<Envelope<LiveJoin>>(`/api/live/${kind}/${id}/join`, { method: "POST" })).data;
}

/** The lecturer marks the class as started (recorded once, for pay); returns the Zoom link for Zoom classes */
export async function startCourseClass(sessionId: number): Promise<ClassTimes> {
  return (await apiRequest<Envelope<ClassTimes>>(`/api/live/course-session/${sessionId}/start`, { method: "POST" })).data;
}

export async function endCourseClass(sessionId: number): Promise<ClassTimes> {
  return (await apiRequest<Envelope<ClassTimes>>(`/api/live/course-session/${sessionId}/end`, { method: "POST" })).data;
}

/** Admin: set the Zoom link of a batch's classes ("" removes it: classes go back to the LMS classroom) */
export async function setBatchZoomLink(batchId: number, liveUrl: string, scope: "upcoming" | "all"): Promise<{ updated: number }> {
  return (await apiRequest<Envelope<{ updated: number }>>(`/api/batches/${batchId}/zoom-link`, { method: "PUT", body: JSON.stringify({ liveUrl, scope }) })).data;
}

export async function getLiveJoins(kind: LiveKind, id: number): Promise<LiveJoinRecord[]> {
  return (await apiRequest<Envelope<LiveJoinRecord[]>>(`/api/live/${kind}/${id}/joins`)).data || [];
}

// ── Admin ──────────────────────────────────────────────────────────────────

export async function getLecturers(): Promise<Lecturer[]> {
  return (await apiRequest<Envelope<Lecturer[]>>("/api/admin/live/lecturers")).data || [];
}

export async function createLecturer(input: {
  fullName: string;
  email: string;
  phone?: string;
  specialization?: string;
}): Promise<LecturerWithEmail> {
  return (
    await apiRequest<Envelope<LecturerWithEmail>>("/api/admin/live/lecturers", { method: "POST", body: JSON.stringify(input) })
  ).data;
}

/** A lecturer as returned after a set-password email was sent */
export type LecturerWithEmail = Lecturer & { setPasswordEmail?: { sent: boolean; error?: string } };

/** Email the lecturer a new link to set their own password */
export async function sendLecturerSetPasswordEmail(instructorId: number): Promise<LecturerWithEmail> {
  return (
    await apiRequest<Envelope<LecturerWithEmail>>(`/api/admin/live/lecturers/${instructorId}/set-password-email`, {
      method: "POST",
    })
  ).data;
}

export async function updateLecturer(
  instructorId: number,
  input: Partial<{ fullName: string; phone: string; specialization: string; status: "ACTIVE" | "INACTIVE" }>
): Promise<Lecturer> {
  return (
    await apiRequest<Envelope<Lecturer>>(`/api/admin/live/lecturers/${instructorId}`, {
      method: "PATCH",
      body: JSON.stringify(input),
    })
  ).data;
}

export async function setLecturerBatches(instructorId: number, batchIds: number[]): Promise<Lecturer> {
  return (
    await apiRequest<Envelope<Lecturer>>(`/api/admin/live/lecturers/${instructorId}/batches`, {
      method: "PUT",
      body: JSON.stringify({ batchIds }),
    })
  ).data;
}

export async function getLiveBatches(): Promise<LiveBatch[]> {
  return (await apiRequest<Envelope<LiveBatch[]>>("/api/admin/live/batches")).data || [];
}


export async function getCourseLecturers(courseId: number): Promise<{ instructorId: number; fullName: string }[]> {
  return (await apiRequest<Envelope<{ instructorId: number; fullName: string }[]>>(`/api/admin/live/courses/${courseId}/lecturers`)).data || [];
}

export async function setCourseLecturers(courseId: number, instructorIds: number[]): Promise<void> {
  await apiRequest(`/api/admin/live/courses/${courseId}/lecturers`, {
    method: "PUT",
    body: JSON.stringify({ instructorIds }),
  });
}
