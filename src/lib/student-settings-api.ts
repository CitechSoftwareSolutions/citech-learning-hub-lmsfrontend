import { authFetch } from "./auth-api";
import { API_BASE } from "./api";

export interface StudentEnrollmentOverview {
  enrollmentId: number;
  batchId: number;
  enrolledAt: string;
  accessStatus: "OPEN" | "CLOSED";
  status: string;
  batch?: {
    batchId: number;
    batchName: string;
    course?: {
      courseId: number;
      courseName: string;
    };
  };
}

export interface StudentProfileData {
  userId: number;
  fullName: string;
  email: string;
  phone?: string | null;
  role: "STUDENT" | string;
  profileImage?: string | null;
  status: "ACTIVE" | "INACTIVE" | "PENDING" | string;
  createdAt: string;
  updatedAt: string;
  student?: {
    studentId: number;
    studentCode: string;
    dob?: string | null;
    address?: string | null;
    guardianName?: string | null;
    guardianPhone?: string | null;
    enrollments?: StudentEnrollmentOverview[];
  };
}

export interface StudentPreferences {
  appearance?: {
    theme?: "light" | "dark" | "system";
    accentColor?: string;
    sidebarPreference?: "expanded" | "collapsed";
  };
  dateTime?: {
    timezone?: string;
    timeFormat?: "12-hour" | "24-hour";
    dateFormat?: string;
  };
  notifications?: {
    assignments?: {
      newAssignment?: boolean;
      deadlineReminder?: boolean;
      resultPublished?: boolean;
    };
    exams?: {
      upcomingExam?: boolean;
      examReminder?: boolean;
      resultAvailable?: boolean;
    };
    courses?: {
      newMaterial?: boolean;
      announcements?: boolean;
      liveSessionUpdates?: boolean;
    };
    payments?: {
      installmentReminder?: boolean;
      paymentOverdue?: boolean;
      paymentConfirmation?: boolean;
    };
    channels?: {
      inApp?: boolean;
      email?: boolean;
    };
  };
  learning?: {
    defaultCourseView?: "grid" | "list";
    resumeBehavior?: "resume_last" | "start_beginning";
    autoplayNext?: boolean;
    autoMarkComplete?: boolean;
  };
  privacy?: {
    profileVisibility?: "private" | "course_members";
  };
}

export interface StudentSessionItem {
  id: string;
  device: string;
  ip: string;
  lastActive: string;
  isCurrent: boolean;
  location?: string;
}

export interface StudentSessionInfo {
  currentSession: {
    device: string;
    browser: string;
    os: string;
    ip: string;
    lastActive: string;
    isCurrent: boolean;
    status: string;
  };
  sessions: StudentSessionItem[];
}

/**
 * Fetch authenticated student's full profile
 */
export async function fetchStudentProfile(): Promise<StudentProfileData> {
  const res = await authFetch(`${API_BASE}/students/settings/profile`);
  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.message || "Failed to fetch student profile");
  }
  return json.data;
}

/**
 * Update authenticated student's personal details
 */
export async function updateStudentProfile(payload: {
  fullName?: string;
  phone?: string | null;
  dob?: string | null;
  address?: string | null;
  guardianName?: string | null;
  guardianPhone?: string | null;
}): Promise<StudentProfileData> {
  const res = await authFetch(`${API_BASE}/students/settings/profile`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const json = await res.json();
  if (!res.ok || !json.success) {
    const err: any = new Error(json.message || "Failed to update profile");
    if (json.errors) err.errors = json.errors;
    throw err;
  }
  return json.data;
}

/**
 * Upload student profile photo
 */
export async function uploadStudentAvatar(file: File): Promise<{ user: StudentProfileData; profileImage: string }> {
  const formData = new FormData();
  formData.append("image", file);

  const res = await authFetch(`${API_BASE}/students/settings/profile/photo`, {
    method: "POST",
    body: formData,
  });
  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.message || "Failed to upload profile photo");
  }
  return json.data;
}

/**
 * Remove student profile photo
 */
export async function removeStudentAvatar(): Promise<{ user: StudentProfileData; message: string }> {
  const res = await authFetch(`${API_BASE}/students/settings/profile/photo`, {
    method: "DELETE",
  });
  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.message || "Failed to remove profile photo");
  }
  return json.data;
}

/**
 * Change student password
 */
export async function changeStudentPassword(payload: {
  currentPassword: string;
  newPassword: string;
}): Promise<{ message: string }> {
  const res = await authFetch(`${API_BASE}/students/settings/security/password`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const json = await res.json();
  if (!res.ok || !json.success) {
    const err: any = new Error(json.message || "Failed to change password");
    if (json.errors) err.errors = json.errors;
    throw err;
  }
  return { message: json.message };
}

/**
 * Change student email address
 */
export async function changeStudentEmail(payload: {
  newEmail: string;
  currentPassword: string;
}): Promise<{ user: StudentProfileData; message: string }> {
  const res = await authFetch(`${API_BASE}/students/settings/security/email`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const json = await res.json();
  if (!res.ok || !json.success) {
    const err: any = new Error(json.message || "Failed to change email address");
    if (json.errors) err.errors = json.errors;
    throw err;
  }
  return json.data;
}

/**
 * Fetch active session metadata
 */
export async function fetchStudentSessionInfo(): Promise<StudentSessionInfo> {
  const res = await authFetch(`${API_BASE}/students/settings/security/sessions`);
  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.message || "Failed to fetch session info");
  }
  return json.data;
}

/**
 * Fetch student preferences
 */
export async function fetchStudentPreferences(): Promise<StudentPreferences> {
  const res = await authFetch(`${API_BASE}/students/settings/preferences`);
  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.message || "Failed to fetch preferences");
  }
  return json.data;
}

/**
 * Save student preferences
 */
export async function saveStudentPreferences(payload: StudentPreferences): Promise<StudentPreferences> {
  const res = await authFetch(`${API_BASE}/students/settings/preferences`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.message || "Failed to save preferences");
  }
  return json.data;
}

/**
 * Export student data
 */
export async function exportStudentDataApi(): Promise<any> {
  const res = await authFetch(`${API_BASE}/students/settings/export-data`);
  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.message || "Failed to export data");
  }
  return json.data;
}
