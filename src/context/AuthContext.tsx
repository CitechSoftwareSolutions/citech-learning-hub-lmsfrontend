"use client";

import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from "react";
import { useRouter, usePathname } from "next/navigation";
import {
  authStorage,
  loginUser,
  logoutUser,
  firstTimePasswordResetApi,
  checkSessionApi,
  checkActiveRoleInBrowser,
  mediaActivity,
  UserSession,
  LoginPayload,
  getActiveRole,
  SESSION_INACTIVITY_TIMEOUT_MS,
} from "@/lib/auth-api";
import { useSessionSync } from "@/hooks/useSessionSync";

/** How often the server is asked whether the account was signed in elsewhere. Every call costs server time. */
const SESSION_CHECK_INTERVAL_MS = 2 * 60 * 1000;

interface AuthContextType {
  user: UserSession | null;
  role: "ADMIN" | "STUDENT" | "INSTRUCTOR" | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (credentials: LoginPayload) => Promise<UserSession>;
  firstTimeLogin: (payload: { email: string; currentPassword: string; newPassword: string }) => Promise<UserSession>;
  logout: () => Promise<void>;
  updateUser: (updatedFields: Partial<UserSession>) => void;
}

/** Each role's own area of the app */
export function homeAreaFor(role: string): string {
  if (role === "ADMIN") return "/admin/";
  if (role === "INSTRUCTOR") return "/instructor/";
  return "/student/";
}

/** Where each role lands after signing in */
export function landingPageFor(role: string): string {
  if (role === "ADMIN") return "/admin/dashboard";
  if (role === "INSTRUCTOR") return "/instructor/dashboard";
  return "/student/dashboard";
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const router = useRouter();
  const pathname = usePathname();

  const [user, setUser] = useState<UserSession | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Keep a ref of the current role for reliable background timers and checks
  const roleRef = useRef<"ADMIN" | "STUDENT" | "INSTRUCTOR" | null>(null);
  roleRef.current = (user?.role as "ADMIN" | "STUDENT" | "INSTRUCTOR") || null;

  // Safe handler for automatic session termination
  const handleAutoLogout = useCallback(
    (reason: "session_expired" | "concurrent_tab" | "concurrent_browser") => {
      const activeRole = roleRef.current || getActiveRole();
      if (reason === "concurrent_tab") {
        // Another tab has claimed the session. Only clear THIS tab's local sessionStorage!
        authStorage.clearTabSession(activeRole);
      } else {
        authStorage.clearAuth(activeRole);
      }
      setUser(null);
      if (typeof window !== "undefined" && !window.location.pathname.includes("/login")) {
        router.push(`/login?reason=${reason}`);
      }
    },
    [router]
  );

  const handleDuplicateSession = useCallback(
    (reason: "concurrent_tab") => {
      handleAutoLogout(reason);
    },
    [handleAutoLogout]
  );

  // Single Tab enforcement per role via BroadcastChannel
  useSessionSync({
    user,
    role: (user?.role as any) || null,
    onDuplicateSession: handleDuplicateSession,
  });

  // Hydrate auth session on mount strictly from this tab's sessionStorage
  // If user opens a new URL tab directly, sessionStorage is empty, sending them to /login
  useEffect(() => {
    try {
      const detectedRole = getActiveRole();
      const storedUser = authStorage.getUser(detectedRole);
      const token = authStorage.getAccessToken(detectedRole);

      if (storedUser && token) {
        setUser(storedUser);
        authStorage.setLastActive(detectedRole);
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Global Media & Visibility Listeners for 15-Minute Away Timeout
  useEffect(() => {
    if (!user) return;

    // Attach listeners to HTML5 video/audio elements and custom events
    const handleMediaPlay = () => mediaActivity.setPlaying(true);
    const handleMediaPause = () => mediaActivity.setPlaying(false);
    const handleMediaTime = () => mediaActivity.recordActivity();

    window.addEventListener("play", handleMediaPlay, true);
    window.addEventListener("pause", handleMediaPause, true);
    window.addEventListener("timeupdate", handleMediaTime, true);
    window.addEventListener("ended", handleMediaPause, true);
    window.addEventListener("citech:media-playing", handleMediaPlay);
    window.addEventListener("citech:media-paused", handleMediaPause);

    // Track away state when page is hidden
    let hiddenSince: number | null = null;
    let awayTimer: NodeJS.Timeout | null = null;

    // Ask the server whether another browser took over the session, at most every
    // SESSION_CHECK_INTERVAL_MS, and only while this tab is in use (in view or playing media)
    let lastSessionCheck = 0;
    const checkSessionIfDue = async () => {
      if (document.visibilityState === "hidden" && !mediaActivity.isPlaying()) return;
      if (Date.now() - lastSessionCheck < SESSION_CHECK_INTERVAL_MS) return;
      lastSessionCheck = Date.now();
      const sessionStatus = await checkSessionApi(roleRef.current || getActiveRole());
      if (!sessionStatus.active && sessionStatus.reason === "concurrent_session") {
        handleAutoLogout("concurrent_browser");
      }
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        // If media is actively playing, don't start the away countdown
        if (mediaActivity.isPlaying()) {
          hiddenSince = null;
          return;
        }

        hiddenSince = Date.now();
        awayTimer = setTimeout(() => {
          if (!mediaActivity.isPlaying() && document.visibilityState === "hidden") {
            handleAutoLogout("session_expired");
          }
        }, SESSION_INACTIVITY_TIMEOUT_MS);
      } else if (document.visibilityState === "visible") {
        // User returned to tab
        if (awayTimer) {
          clearTimeout(awayTimer);
          awayTimer = null;
        }

        if (hiddenSince !== null) {
          const elapsed = Date.now() - hiddenSince;
          hiddenSince = null;
          if (elapsed >= SESSION_INACTIVITY_TIMEOUT_MS && !mediaActivity.isPlaying()) {
            handleAutoLogout("session_expired");
            return;
          }
        }
        void checkSessionIfDue();
      }
    };

    document.addEventListener("visibilitychange", onVisibilityChange);

    // Every 15s: away timeout (in the browser only), and the session check when it is due
    const interval = setInterval(() => {
      // 1. Check away timeout if tab is hidden
      if (document.visibilityState === "hidden") {
        if (!mediaActivity.isPlaying()) {
          if (hiddenSince === null) {
            hiddenSince = Date.now();
          } else if (Date.now() - hiddenSince >= SESSION_INACTIVITY_TIMEOUT_MS) {
            handleAutoLogout("session_expired");
            return;
          }
        } else {
          hiddenSince = null;
        }
      } else {
        hiddenSince = null;
      }

      // 2. Cross-browser single session check
      void checkSessionIfDue();
    }, 15 * 1000);

    return () => {
      window.removeEventListener("play", handleMediaPlay, true);
      window.removeEventListener("pause", handleMediaPause, true);
      window.removeEventListener("timeupdate", handleMediaTime, true);
      window.removeEventListener("ended", handleMediaPause, true);
      window.removeEventListener("citech:media-playing", handleMediaPlay);
      window.removeEventListener("citech:media-paused", handleMediaPause);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      if (awayTimer) clearTimeout(awayTimer);
      clearInterval(interval);
    };
  }, [user, handleAutoLogout]);

  const login = useCallback(
    async (credentials: LoginPayload): Promise<UserSession> => {
      setIsLoading(true);
      try {
        const data = await loginUser(credentials);
        const role = data.user.role as "ADMIN" | "STUDENT" | "INSTRUCTOR";

        // Enforce single active tab per role in the browser
        const isAlreadyActive = await checkActiveRoleInBrowser(role);
        if (isAlreadyActive) {
          authStorage.clearTabSession(role);
          const err: any = new Error(
            role === "STUDENT"
              ? "A student account is already active in another tab. You cannot open two student accounts at the same time."
              : role === "INSTRUCTOR"
                ? "A lecturer account is already active in another tab. You cannot open two lecturer accounts at the same time."
                : "An admin account is already active in another tab. You cannot open two admin accounts at the same time."
          );
          err.isDuplicateRole = true;
          throw err;
        }

        setUser(data.user);

        // Return to the page that sent the user to login, but only inside their
        // own area of the app; otherwise smart RBAC redirection.
        const home = homeAreaFor(data.user.role);
        const next = new URLSearchParams(window.location.search).get("next");
        if (next && next.startsWith(home) && !next.startsWith("//")) {
          router.push(next);
        } else {
          router.push(landingPageFor(data.user.role));
        }

        return data.user;
      } finally {
        setIsLoading(false);
      }
    },
    [router]
  );

  const firstTimeLogin = useCallback(
    async (payload: { email: string; currentPassword: string; newPassword: string }): Promise<UserSession> => {
      setIsLoading(true);
      try {
        const data = await firstTimePasswordResetApi(payload);
        const role = data.user.role as "ADMIN" | "STUDENT" | "INSTRUCTOR";

        // Enforce single active tab per role in the browser
        const isAlreadyActive = await checkActiveRoleInBrowser(role);
        if (isAlreadyActive) {
          authStorage.clearTabSession(role);
          const err: any = new Error(
            role === "STUDENT"
              ? "A student account is already active in another tab. You cannot open two student accounts at the same time."
              : role === "INSTRUCTOR"
                ? "A lecturer account is already active in another tab. You cannot open two lecturer accounts at the same time."
                : "An admin account is already active in another tab. You cannot open two admin accounts at the same time."
          );
          err.isDuplicateRole = true;
          throw err;
        }

        setUser(data.user);

        router.push(landingPageFor(data.user.role));

        return data.user;
      } finally {
        setIsLoading(false);
      }
    },
    [router]
  );

  const logout = useCallback(async () => {
    setIsLoading(true);
    try {
      const activeRole = roleRef.current || getActiveRole();
      await logoutUser(activeRole);
      setUser(null);
      router.push("/login");
    } finally {
      setIsLoading(false);
    }
  }, [router]);

  const updateUser = useCallback((updatedFields: Partial<UserSession>) => {
    setUser((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, ...updatedFields };
      if (typeof window !== "undefined") {
        const role = (updated.role || "student").toLowerCase();
        localStorage.setItem(`citech_${role}_user`, JSON.stringify(updated));
        localStorage.setItem("citech_user", JSON.stringify(updated));
      }
      return updated;
    });
  }, []);

  const value = {
    user,
    role: (user?.role as "ADMIN" | "STUDENT" | "INSTRUCTOR") || null,
    isAuthenticated: !!user && !!authStorage.getAccessToken((user?.role as any) || null),
    isLoading,
    login,
    firstTimeLogin,
    logout,
    updateUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
