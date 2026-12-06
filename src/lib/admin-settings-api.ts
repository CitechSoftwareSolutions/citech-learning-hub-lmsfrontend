import { authFetch, API_BASE, UserSession } from "./auth-api";

export interface AdminProfileData {
  userId: number;
  fullName: string;
  email: string;
  phone?: string | null;
  role: "ADMIN" | "INSTRUCTOR" | "STUDENT";
  profileImage?: string | null;
  status: "ACTIVE" | "INACTIVE" | "PENDING";
  createdAt: string;
  updatedAt: string;
}

export interface UserPreferences {
  appearance: {
    theme: "light" | "dark" | "system";
    accentColor: "blue" | "sapphire" | "violet" | "amber" | "black" | "teal";
    sidebarPreference: "expanded" | "collapsed";
    interfaceDensity: "comfortable" | "compact";
  };
  notifications: {
    studentRegistration: boolean;
    newEnrollment: boolean;
    paymentReceived: boolean;
    paymentOverdue: boolean;
    upcomingInstallment: boolean;
    assignmentSubmission: boolean;
    examSubmission: boolean;
    systemAnnouncements: boolean;
    securityAlerts: boolean;
  };
}

export interface SystemSettings {
  general: {
    lmsName: string;
    organizationName: string;
    contactEmail: string;
    contactPhone: string;
    timezone: string;
    dateFormat: string;
    defaultLanguage: string;
  };
  branding: {
    logoUrl?: string | null;
    faviconUrl?: string | null;
    portalTitle: string;
    loginTagline: string;
    primaryAccent: string;
    footerText: string;
  };
  payment: {
    currencyCode: string;
    currencySymbol: string;
    installmentReminderDays: number;
    overdueGraceDays: number;
    enableOverdueAlerts: boolean;
    enableReceiptGeneration: boolean;
    receiptHeader: string;
    receiptNotes: string;
    /** Bank transfer: the academy's account, shown to everyone paying */
    bankName?: string;
    bankBranch?: string;
    bankAccountName?: string;
    bankAccountNumber?: string;
    bankInstructions?: string;
  };
}

export interface SessionInfo {
  currentSession: {
    device: string;
    browser: string;
    os: string;
    ip: string;
    lastActive: string;
    isCurrent: boolean;
    status: string;
  };
  sessions: Array<{
    id: string;
    device: string;
    ip: string;
    lastActive: string;
    isCurrent: boolean;
    location: string;
  }>;
  twoFactorStatus?: {
    enabled: boolean;
    method: string;
    recommended: boolean;
    message: string;
  };
}

/**
 * Fetch administrator profile
 */
export async function fetchAdminProfile(): Promise<AdminProfileData> {
  const res = await authFetch(`${API_BASE}/admin/settings/profile`);
  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to fetch admin profile");
  }
  return json.data;
}

/**
 * Update administrator profile personal information
 */
export async function updateAdminProfile(payload: {
  fullName?: string;
  phone?: string;
}): Promise<AdminProfileData> {
  const res = await authFetch(`${API_BASE}/admin/settings/profile`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
  const json = await res.json();
  if (!res.ok || json.success === false) {
    const err: any = new Error(json.message || "Failed to update profile");
    err.errors = json.errors;
    throw err;
  }
  return json.data;
}

/**
 * Upload new admin profile photo
 */
export async function uploadAdminAvatar(file: File): Promise<{ user: AdminProfileData; profileImage: string }> {
  const formData = new FormData();
  formData.append("image", file);

  const res = await authFetch(`${API_BASE}/admin/settings/profile/photo`, {
    method: "POST",
    body: formData,
  });
  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to upload profile photo");
  }
  return json.data;
}

/**
 * Remove admin profile photo
 */
export async function removeAdminAvatar(): Promise<AdminProfileData> {
  const res = await authFetch(`${API_BASE}/admin/settings/profile/photo`, {
    method: "DELETE",
  });
  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to remove profile photo");
  }
  return json.data;
}

/**
 * Change administrator password
 */
export async function changeAdminPassword(payload: {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}): Promise<string> {
  const res = await authFetch(`${API_BASE}/admin/settings/security/password`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
  const json = await res.json();
  if (!res.ok || json.success === false) {
    const err: any = new Error(json.message || "Failed to change password");
    err.errors = json.errors;
    throw err;
  }
  return json.message;
}

/**
 * Change administrator email address
 */
export async function changeAdminEmail(payload: {
  newEmail: string;
  currentPassword: string;
}): Promise<{ user: AdminProfileData; message: string }> {
  const res = await authFetch(`${API_BASE}/admin/settings/security/email`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
  const json = await res.json();
  if (!res.ok || json.success === false) {
    const err: any = new Error(json.message || "Failed to change email address");
    err.errors = json.errors;
    throw err;
  }
  return {
    user: json.data,
    message: json.message,
  };
}

/**
 * Fetch security and session information
 */
export async function fetchSessionInfo(): Promise<SessionInfo> {
  const res = await authFetch(`${API_BASE}/admin/settings/security/sessions`);
  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to fetch session information");
  }
  return json.data;
}

/**
 * Fetch administrator user preferences
 */
export async function fetchAdminPreferences(): Promise<UserPreferences> {
  const res = await authFetch(`${API_BASE}/admin/settings/preferences`);
  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to fetch user preferences");
  }
  return json.data;
}

/**
 * Save administrator user preferences
 */
export async function saveAdminPreferences(preferences: Partial<UserPreferences>): Promise<UserPreferences> {
  const res = await authFetch(`${API_BASE}/admin/settings/preferences`, {
    method: "PATCH",
    body: JSON.stringify(preferences),
  });
  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to save user preferences");
  }
  return json.data;
}

/**
 * Fetch system-wide LMS settings
 */
export async function fetchSystemSettings(): Promise<SystemSettings> {
  const res = await authFetch(`${API_BASE}/admin/settings/system`);
  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to fetch system settings");
  }
  return json.data;
}

/**
 * Save system-wide LMS settings
 */
export async function saveSystemSettings(settings: Partial<SystemSettings>): Promise<SystemSettings> {
  const res = await authFetch(`${API_BASE}/admin/settings/system`, {
    method: "PATCH",
    body: JSON.stringify(settings),
  });
  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to save system settings");
  }
  return json.data;
}

/**
 * Upload custom LMS Logo
 */
export async function uploadLmsLogo(file: File): Promise<{ logoUrl: string; settings: SystemSettings }> {
  const formData = new FormData();
  formData.append("image", file);

  const res = await authFetch(`${API_BASE}/admin/settings/system/logo`, {
    method: "POST",
    body: formData,
  });
  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to upload logo");
  }
  return json.data;
}
