import { withBasePath } from "@/lib/basePath";
export const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

export interface LoginPayload {
  email: string;
  password?: string;
}

export interface UserSession {
  userId: number;
  fullName: string;
  email: string;
  phone?: string | null;
  role: "ADMIN" | "INSTRUCTOR" | "STUDENT";
  status: "ACTIVE" | "INACTIVE" | "PENDING";
  profileImage?: string | null;
  student?: {
    studentId: number;
    studentCode: string;
    dob?: string;
    address?: string;
  } | null;
}

export interface LoginResponseData {
  user: UserSession;
  accessToken: string;
  refreshToken?: string;
}

export const SESSION_INACTIVITY_TIMEOUT_MS = 15 * 60 * 1000; // 15 minutes of away timeout

export function getActiveRole(): "ADMIN" | "STUDENT" | "INSTRUCTOR" | null {
  if (typeof window === "undefined") return null;
  const path = window.location.pathname;
  if (path.startsWith("/admin")) return "ADMIN";
  if (path.startsWith("/student")) return "STUDENT";
  if (path.startsWith("/instructor")) return "INSTRUCTOR";
  const tabRole = sessionStorage.getItem("citech_tab_role") as any;
  if (tabRole === "ADMIN" || tabRole === "STUDENT" || tabRole === "INSTRUCTOR") return tabRole;
  return null;
}

let isMediaCurrentlyPlaying = false;
let mediaActiveLastTimestamp = 0;

export const mediaActivity = {
  setPlaying: (playing: boolean) => {
    isMediaCurrentlyPlaying = playing;
    if (playing) {
      mediaActiveLastTimestamp = Date.now();
    }
  },
  recordActivity: () => {
    mediaActiveLastTimestamp = Date.now();
  },
  isPlaying: (): boolean => {
    return isMediaCurrentlyPlaying || Date.now() - mediaActiveLastTimestamp < 30 * 1000;
  },
};

export const authStorage = {
  getAccessToken: (roleOverride?: string | null): string | null => {
    if (typeof window === "undefined") return null;
    const role = (roleOverride || getActiveRole())?.toLowerCase();
    if (role) {
      const scoped = sessionStorage.getItem(`citech_${role}_access_token`);
      if (scoped) return scoped;
    }
    return sessionStorage.getItem("citech_access_token");
  },
  getRefreshToken: (roleOverride?: string | null): string | null => {
    if (typeof window === "undefined") return null;
    const role = (roleOverride || getActiveRole())?.toLowerCase();
    if (role) {
      const scoped = sessionStorage.getItem(`citech_${role}_refresh_token`);
      if (scoped) return scoped;
    }
    return sessionStorage.getItem("citech_refresh_token");
  },
  getUser: (roleOverride?: string | null): UserSession | null => {
    if (typeof window === "undefined") return null;
    const role = (roleOverride || getActiveRole())?.toLowerCase();
    let str: string | null = null;
    if (role) {
      str = sessionStorage.getItem(`citech_${role}_user`);
    }
    if (!str) {
      str = sessionStorage.getItem("citech_user");
    }
    if (!str) return null;
    try {
      return JSON.parse(str);
    } catch {
      return null;
    }
  },
  getLastActive: (roleOverride?: string | null): number => {
    if (typeof window === "undefined") return 0;
    const role = (roleOverride || getActiveRole())?.toLowerCase();
    let str: string | null = null;
    if (role) {
      str = sessionStorage.getItem(`citech_${role}_last_active`);
    }
    if (!str) {
      str = sessionStorage.getItem("citech_last_active");
    }
    if (!str) return 0;
    const val = parseInt(str, 10);
    return isNaN(val) ? 0 : val;
  },
  setLastActive: (roleOverride?: string | null) => {
    if (typeof window === "undefined") return;
    const now = String(Date.now());
    const role = (roleOverride || getActiveRole())?.toLowerCase();
    if (role) {
      sessionStorage.setItem(`citech_${role}_last_active`, now);
    }
    sessionStorage.setItem("citech_last_active", now);
  },
  isSessionExpired: (roleOverride?: string | null): boolean => {
    if (typeof window === "undefined") return true;
    const token = authStorage.getAccessToken(roleOverride);
    if (!token) return true;
    // Note: Tab away inactivity is managed by AuthContext visibility listeners
    return false;
  },
  setAuth: (data: LoginResponseData) => {
    if (typeof window === "undefined") return;
    const role = (data.user?.role || "STUDENT").toLowerCase();
    const now = String(Date.now());

    // Record tab role in current sessionStorage
    sessionStorage.setItem("citech_tab_role", data.user?.role || "STUDENT");

    // Strictly tab-scoped storage so entering URLs in new tabs does not leak sessions
    sessionStorage.setItem(`citech_${role}_access_token`, data.accessToken);
    if (data.refreshToken) {
      sessionStorage.setItem(`citech_${role}_refresh_token`, data.refreshToken);
    }
    sessionStorage.setItem(`citech_${role}_user`, JSON.stringify(data.user));
    sessionStorage.setItem(`citech_${role}_last_active`, now);

    // Tab-local fallback
    sessionStorage.setItem("citech_access_token", data.accessToken);
    if (data.refreshToken) {
      sessionStorage.setItem("citech_refresh_token", data.refreshToken);
    }
    sessionStorage.setItem("citech_user", JSON.stringify(data.user));
    sessionStorage.setItem("citech_last_active", now);

    // Clean up any stale localStorage tokens
    try {
      ["admin", "student", "instructor"].forEach((r) => {
        localStorage.removeItem(`citech_${r}_access_token`);
        localStorage.removeItem(`citech_${r}_refresh_token`);
        localStorage.removeItem(`citech_${r}_user`);
        localStorage.removeItem(`citech_${r}_last_active`);
      });
      localStorage.removeItem("citech_access_token");
      localStorage.removeItem("citech_refresh_token");
      localStorage.removeItem("citech_user");
      localStorage.removeItem("citech_last_active");
    } catch {}
  },
  clearAuth: (roleOverride?: string | null) => {
    if (typeof window === "undefined") return;
    const role = (roleOverride || getActiveRole())?.toLowerCase();
    if (role) {
      sessionStorage.removeItem(`citech_${role}_access_token`);
      sessionStorage.removeItem(`citech_${role}_refresh_token`);
      sessionStorage.removeItem(`citech_${role}_user`);
      sessionStorage.removeItem(`citech_${role}_last_active`);
    } else {
      ["admin", "student", "instructor"].forEach((r) => {
        sessionStorage.removeItem(`citech_${r}_access_token`);
        sessionStorage.removeItem(`citech_${r}_refresh_token`);
        sessionStorage.removeItem(`citech_${r}_user`);
        sessionStorage.removeItem(`citech_${r}_last_active`);
      });
    }

    sessionStorage.removeItem("citech_tab_role");
    sessionStorage.removeItem("citech_access_token");
    sessionStorage.removeItem("citech_refresh_token");
    sessionStorage.removeItem("citech_user");
    sessionStorage.removeItem("citech_last_active");

    try {
      ["admin", "student", "instructor"].forEach((r) => {
        localStorage.removeItem(`citech_${r}_access_token`);
        localStorage.removeItem(`citech_${r}_refresh_token`);
        localStorage.removeItem(`citech_${r}_user`);
        localStorage.removeItem(`citech_${r}_last_active`);
      });
      localStorage.removeItem("citech_access_token");
      localStorage.removeItem("citech_refresh_token");
      localStorage.removeItem("citech_user");
      localStorage.removeItem("citech_last_active");
    } catch {}
  },
  clearTabSession: (roleOverride?: string | null) => {
    if (typeof window === "undefined") return;
    const role = (roleOverride || getActiveRole())?.toLowerCase();
    if (role) {
      sessionStorage.removeItem(`citech_${role}_access_token`);
      sessionStorage.removeItem(`citech_${role}_refresh_token`);
      sessionStorage.removeItem(`citech_${role}_user`);
      sessionStorage.removeItem(`citech_${role}_last_active`);
    } else {
      ["admin", "student", "instructor"].forEach((r) => {
        sessionStorage.removeItem(`citech_${r}_access_token`);
        sessionStorage.removeItem(`citech_${r}_refresh_token`);
        sessionStorage.removeItem(`citech_${r}_user`);
        sessionStorage.removeItem(`citech_${r}_last_active`);
      });
    }

    sessionStorage.removeItem("citech_tab_role");
    sessionStorage.removeItem("citech_access_token");
    sessionStorage.removeItem("citech_refresh_token");
    sessionStorage.removeItem("citech_user");
    sessionStorage.removeItem("citech_last_active");
  },
};

/**
 * Real-time check via BroadcastChannel to query if a role is already open in another tab
 */
export function checkActiveRoleInBrowser(targetRole: "ADMIN" | "STUDENT" | "INSTRUCTOR"): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window === "undefined" || typeof BroadcastChannel === "undefined") {
      resolve(false);
      return;
    }

    const channel = new BroadcastChannel("citech_session_hub");
    let isRoleActive = false;
    const currentTabId = sessionStorage.getItem("citech_tab_instance_id") || "";

    const onMessage = (event: MessageEvent) => {
      if (
        event.data?.type === "PONG_ACTIVE_TAB" &&
        event.data?.tabId !== currentTabId &&
        event.data?.role === targetRole
      ) {
        isRoleActive = true;
      }
    };

    channel.addEventListener("message", onMessage);
    channel.postMessage({ type: "PING_ACTIVE_TABS", tabId: currentTabId });

    setTimeout(() => {
      channel.removeEventListener("message", onMessage);
      channel.close();
      resolve(isRoleActive);
    }, 120);
  });
}

export async function loginUser(payload: LoginPayload): Promise<LoginResponseData> {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  const json = await res.json();

  if (!res.ok || json.success === false) {
    const error: any = new Error(json.message || "Invalid credentials");
    error.errors = json.errors;
    error.status = res.status;
    throw error;
  }

  authStorage.setAuth(json.data);
  return json.data;
}

export async function firstTimePasswordResetApi(payload: {
  email: string;
  currentPassword: string;
  newPassword: string;
}): Promise<LoginResponseData> {
  const res = await fetch(`${API_BASE}/auth/first-time-password`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  const json = await res.json();

  if (!res.ok || json.success === false) {
    const error: any = new Error(json.message || "Failed to update password");
    error.errors = json.errors;
    error.status = res.status;
    throw error;
  }

  authStorage.setAuth(json.data);
  return json.data;
}

export async function forgotPasswordApi(email: string): Promise<{ success: boolean; message: string }> {
  const res = await fetch(`${API_BASE}/auth/forgot-password`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email }),
  });

  const json = await res.json();

  if (!res.ok || json.success === false) {
    const error: any = new Error(json.message || "Failed to process password reset request");
    error.errors = json.errors;
    error.status = res.status;
    throw error;
  }

  return json;
}

export async function verifyOtpApi(payload: {
  email: string;
  otp: string;
}): Promise<{ success: boolean; message: string; resetToken: string }> {
  const res = await fetch(`${API_BASE}/auth/verify-otp`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  const json = await res.json();

  if (!res.ok || json.success === false) {
    const error: any = new Error(json.message || "Invalid or expired verification code");
    error.errors = json.errors;
    error.status = res.status;
    throw error;
  }

  return json;
}

export async function resetPasswordApi(payload: {
  token: string;
  newPassword: string;
}): Promise<{ success: boolean; message: string }> {
  const res = await fetch(`${API_BASE}/auth/reset-password`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  const json = await res.json();

  if (!res.ok || json.success === false) {
    const error: any = new Error(json.message || "Failed to reset password");
    error.errors = json.errors;
    error.status = res.status;
    throw error;
  }

  return json;
}

let refreshPromise: Promise<string | null> | null = null;

export async function refreshAccessToken(roleOverride?: string | null): Promise<string | null> {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    try {
      const refreshToken = authStorage.getRefreshToken(roleOverride);
      if (!refreshToken) return null;

      const res = await fetch(`${API_BASE}/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken }),
      });

      const json = await res.json();
      if (!res.ok || json.success === false || !json.data?.accessToken) {
        if (json.message && json.message.toLowerCase().includes("another browser")) {
          authStorage.clearAuth(roleOverride);
          if (typeof window !== "undefined" && !window.location.pathname.includes("/login")) {
            window.location.href = withBasePath("/login?reason=concurrent_browser");
          }
        }
        return null;
      }

      authStorage.setAuth(json.data);
      return json.data.accessToken as string;
    } catch {
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

export async function checkSessionApi(roleOverride?: string | null): Promise<{ active: boolean; reason?: string }> {
  const token = authStorage.getAccessToken(roleOverride);
  if (!token) {
    return { active: false, reason: "no_token" };
  }
  try {
    const res = await fetch(`${API_BASE}/auth/session-check`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    const json = await res.json();
    if (res.ok && json.success && json.data) {
      return json.data;
    }
    if (res.status === 401) {
      return { active: false, reason: "invalid_or_expired" };
    }
    return { active: false, reason: json.message || "unknown" };
  } catch {
    // Network offline resilience
    return { active: true, reason: "network_error" };
  }
}

export async function authFetch(url: string, options: RequestInit = {}, roleOverride?: string | null): Promise<Response> {
  // Update last active on request
  authStorage.setLastActive(roleOverride);

  let token = authStorage.getAccessToken(roleOverride);

  const headers = new Headers(options.headers || {});
  if (!headers.has("Content-Type") && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  let response = await fetch(url, { ...options, headers });

  // If 401 Unauthorized, automatically attempt refresh token renewal
  if (response.status === 401) {
    const newToken = await refreshAccessToken(roleOverride);
    if (newToken) {
      headers.set("Authorization", `Bearer ${newToken}`);
      response = await fetch(url, { ...options, headers });
    } else {
      authStorage.clearAuth(roleOverride);
      if (typeof window !== "undefined" && !window.location.pathname.includes("/login")) {
        window.location.href = withBasePath("/login?reason=session_expired");
      }
    }
  }

  return response;
}

export async function logoutUser(roleOverride?: string | null): Promise<void> {
  try {
    const token = authStorage.getAccessToken(roleOverride);
    if (token) {
      await fetch(`${API_BASE}/auth/logout`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
    }
  } catch {
    // Ignore network errors on logout
  } finally {
    authStorage.clearAuth(roleOverride);
  }
}

export interface PublicBrandingData {
  logoUrl: string | null;
  portalTitle: string;
  loginTagline: string;
  lmsName: string;
  primaryAccent: string;
}

export async function fetchPublicBrandingApi(): Promise<PublicBrandingData> {
  try {
    const res = await fetch(`${API_BASE}/auth/branding`);
    const json = await res.json();
    if (json.success && json.data) {
      if (typeof window !== "undefined") {
        if (json.data.logoUrl) {
          localStorage.setItem("citech_lms_logo", json.data.logoUrl);
        } else {
          localStorage.removeItem("citech_lms_logo");
        }
      }
      return json.data;
    }
  } catch (e) {
    console.warn("Could not fetch branding details:", e);
  }
  return {
    logoUrl: typeof window !== "undefined" ? localStorage.getItem("citech_lms_logo") : null,
    portalTitle: "CITECH LMS",
    loginTagline: "CITECH Learning Hub",
    lmsName: "CITECH LMS",
    primaryAccent: "blue",
  };
}

