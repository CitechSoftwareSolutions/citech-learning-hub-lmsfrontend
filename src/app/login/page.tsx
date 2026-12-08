"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";

import { withBasePath } from "@/lib/basePath";
interface PasswordCondition {
  id: string;
  label: string;
  met: boolean;
}

interface PasswordAnalysis {
  conditions: PasswordCondition[];
  metCount: number;
  strengthLabel: string;
  strengthColor: string;
  strengthTextColor: string;
  activeBars: number;
}

function evaluatePassword(password: string): PasswordAnalysis {
  const conditions: PasswordCondition[] = [
    { id: "length", label: "At least 8 characters", met: password.length >= 8 },
    { id: "upper", label: "Uppercase letter (A-Z)", met: /[A-Z]/.test(password) },
    { id: "lower", label: "Lowercase letter (a-z)", met: /[a-z]/.test(password) },
    { id: "number", label: "One number (0-9)", met: /[0-9]/.test(password) },
    { id: "special", label: "Special symbol (!@#$...)", met: /[^A-Za-z0-9]/.test(password) },
  ];

  const metCount = conditions.filter((c) => c.met).length;

  if (!password) {
    return {
      conditions,
      metCount: 0,
      strengthLabel: "Enter a password",
      strengthColor: "bg-slate-200",
      strengthTextColor: "text-slate-400",
      activeBars: 0,
    };
  }

  if (metCount <= 2) {
    return {
      conditions,
      metCount,
      strengthLabel: "Weak",
      strengthColor: "bg-rose-500",
      strengthTextColor: "text-rose-600",
      activeBars: 1,
    };
  }

  if (metCount === 3) {
    return {
      conditions,
      metCount,
      strengthLabel: "Fair",
      strengthColor: "bg-amber-500",
      strengthTextColor: "text-amber-600",
      activeBars: 2,
    };
  }

  if (metCount === 4) {
    return {
      conditions,
      metCount,
      strengthLabel: "Good",
      strengthColor: "bg-brand-500",
      strengthTextColor: "text-brand-600",
      activeBars: 3,
    };
  }

  return {
    conditions,
    metCount,
    strengthLabel: password.length >= 12 ? "Very Strong" : "Strong",
    strengthColor: "bg-brand-600",
    strengthTextColor: "text-brand-700",
    activeBars: 4,
  };
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login, firstTimeLogin } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // First-time login state
  const [isFirstTimeMode, setIsFirstTimeMode] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const pwdAnalysis = evaluatePassword(newPassword);

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [logoUrl, setLogoUrl] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("citech_lms_logo");
      if (saved) setLogoUrl(saved);
    } catch (e) {}
  }, []);

  // Handle URL credentials autofill
  useEffect(() => {
    const urlEmail = searchParams.get("email");
    const urlPassword = searchParams.get("initial") || searchParams.get("password");

    if (urlEmail) {
      setEmail(urlEmail.trim());
    }
    if (urlPassword) {
      setPassword(urlPassword);
    }
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");
    setFieldErrors({});

    // Step 1: In Initial Login View
    if (!isFirstTimeMode) {
      if (!email.trim()) {
        setFieldErrors((prev) => ({ ...prev, email: "A valid email address is required" }));
        return;
      }
      if (!password) {
        setFieldErrors((prev) => ({ ...prev, password: "Password is required" }));
        return;
      }

      // If user came via onboarding link (initial or password query param), transition to First-Time Password Change step
      const hasInitialParam = Boolean(searchParams.get("initial") || searchParams.get("password"));
      if (hasInitialParam) {
        setIsFirstTimeMode(true);
        return;
      }

      // Regular Login
      try {
        setLoading(true);
        await login({ email: email.trim(), password });
      } catch (err: any) {
        if (err.errors) {
          setFieldErrors(err.errors);
        } else {
          setErrorMessage(err.message || "Invalid email or password. Please try again.");
        }
      } finally {
        setLoading(false);
      }
      return;
    }

    // Step 2: First-Time Password Change Submission
    const errors: Record<string, string> = {};
    if (!newPassword) {
      errors.newPassword = "New password is required";
    } else if (newPassword.length < 8) {
      errors.newPassword = "Password must be at least 8 characters long";
    }

    if (!confirmPassword) {
      errors.confirmPassword = "Confirm password is required";
    } else if (newPassword !== confirmPassword) {
      errors.confirmPassword = "Passwords do not match";
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    try {
      setLoading(true);
      await firstTimeLogin({
        email: email.trim(),
        currentPassword: password,
        newPassword,
      });
      // firstTimeLogin automatically redirects to /student/dashboard
    } catch (err: any) {
      if (err.errors) {
        setFieldErrors(err.errors);
      } else {
        setErrorMessage(err.message || "Failed to set new password. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{ colorScheme: "light" }}
      className="login-root min-h-screen relative overflow-hidden font-sans text-[#0f1e3d] flex items-center justify-center p-4 sm:p-6 select-none"
    >
      {/* Light Theme Specular Light Shaft & Glowing Orbs */}
      <div className="light-beam-shaft" aria-hidden="true" />
      <div
        className="ambient-glow-orb top-[-10%] right-[15%] w-[450px] h-[450px] bg-brand-200/35"
        aria-hidden="true"
      />
      <div
        className="ambient-glow-orb bottom-[-10%] left-[10%] w-[500px] h-[500px] bg-sky-100/40"
        aria-hidden="true"
      />

      {/* Glassmorphic Login Card */}
      <main className="entrance-anim w-full max-w-[400px] glass-login-card rounded-[28px] px-7 py-8 sm:py-9 relative z-10">
        {/* Site Emblem Logo */}
        <div className="flex flex-col items-center justify-center mb-4">
          <div className="w-20 h-20 relative flex items-center justify-center">
            <img
              src={logoUrl || withBasePath("/logo.png")}
              alt="CITECH Learning Hub"
              className="w-full h-full object-contain"
            />
          </div>
        </div>

        {/* Dynamic Header */}
        {!isFirstTimeMode ? (
          <>
            <h1 className="font-fraunces text-[26px] sm:text-[28px] font-medium text-[#0f1e3d] text-center tracking-tight">
              Welcome back
            </h1>
            <p className="text-center text-[13px] text-slate-500 mt-1.5 mb-6">
              Sign in to view your records and study modules
            </p>
          </>
        ) : (
          <>
            <div className="flex items-center justify-center gap-1.5 mb-1 text-[#2563eb] bg-brand-50 w-fit mx-auto px-3 py-1 rounded-full text-xs font-semibold">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
              <span>First-time Setup</span>
            </div>
            <h1 className="font-fraunces text-[24px] sm:text-[26px] font-medium text-[#0f1e3d] text-center tracking-tight">
              Create New Password
            </h1>
            <p className="text-center text-[13px] text-slate-500 mt-1.5 mb-6">
              Please choose a secure personal password for your learning account
            </p>
          </>
        )}

        {/* Session Expired / Concurrent Notices */}
        {!errorMessage && searchParams.get("reason") === "session_expired" && (
          <div className="mb-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium flex items-center gap-2">
            <svg className="w-4 h-4 text-amber-600 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 14 16 14" />
            </svg>
            <span>Your session expired after 15 minutes away from the site. Please sign in again.</span>
          </div>
        )}

        {!errorMessage && searchParams.get("reason") === "concurrent_tab" && (
          <div className="mb-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium flex items-center gap-2">
            <svg className="w-4 h-4 text-amber-600 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <span>You have been signed out because this account was opened in another browser tab.</span>
          </div>
        )}

        {!errorMessage && searchParams.get("reason") === "concurrent_browser" && (
          <div className="mb-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium flex items-center gap-2">
            <svg className="w-4 h-4 text-amber-600 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <span>You have been signed out because this account was signed into from another browser or device.</span>
          </div>
        )}

        {/* Global Error Banner */}
        {errorMessage && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
            <svg className="w-4 h-4 text-rose-500 shrink-0" fill="currentColor" viewBox="0 0 20 20">
              <path
                fillRule="evenodd"
                d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                clipRule="evenodd"
              />
            </svg>
            <span>{errorMessage}</span>
          </div>
        )}

        <form className="space-y-4" onSubmit={handleSubmit}>
          {!isFirstTimeMode ? (
            /* STEP 1: Email & Password Fields */
            <>
              {/* Email Field */}
              <div>
                <label className="block text-[13px] font-medium text-slate-600 mb-1.5" htmlFor="email">
                  Email
                </label>
                <div className="relative">
                  <input
                    className={`field-input w-full text-slate-800 text-sm rounded-xl py-2.5 pl-3.5 pr-9 ${
                      fieldErrors.email ? "border-rose-300 bg-rose-50/40" : ""
                    }`}
                    id="email"
                    name="email"
                    type="email"
                    placeholder="yourname@domain.com"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                  <svg
                    className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    viewBox="0 0 24 24"
                  >
                    <path
                      d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
                {fieldErrors.email && (
                  <p className="text-[11px] text-rose-600 font-medium mt-1">{fieldErrors.email}</p>
                )}
              </div>

              {/* Password Field */}
              <div>
                <label className="block text-[13px] font-medium text-slate-600 mb-1.5" htmlFor="password">
                  Password
                </label>
                <div className="relative">
                  <input
                    className={`field-input w-full text-slate-800 text-sm rounded-xl py-2.5 pl-3.5 pr-9 ${
                      fieldErrors.password ? "border-rose-300 bg-rose-50/40" : ""
                    }`}
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••••••"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button
                    aria-label="Toggle password visibility"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus:outline-none cursor-pointer"
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? (
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.6" viewBox="0 0 24 24">
                        <path
                          d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        <path
                          d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    ) : (
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.6" viewBox="0 0 24 24">
                        <path
                          d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    )}
                  </button>
                </div>
                {fieldErrors.password && (
                  <p className="text-[11px] text-rose-600 font-medium mt-1">{fieldErrors.password}</p>
                )}
              </div>

              <div className="flex justify-end">
                <Link
                  className="text-[13px] font-medium text-[#2563eb] hover:text-[#1e3a8a] transition-colors"
                  href="/forgot-password"
                >
                  Forgot password?
                </Link>
              </div>

              <button
                className="w-full bg-[#2563eb] hover:bg-[#1e3a8a] active:scale-[0.99] text-white text-sm font-semibold py-3 px-4 rounded-xl shadow-[0_10px_24px_-8px_rgba(14,159,110,0.45)] transition-all duration-200 mt-1 cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60"
                type="submit"
                disabled={loading}
              >
                {loading ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : null}
                <span>{loading ? "Signing in..." : "Sign in"}</span>
              </button>
            </>
          ) : (
            /* STEP 2: New Password & Confirm Password Fields */
            <>
              <div className="p-3 bg-slate-50 border border-slate-200/80 rounded-xl mb-3">
                <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Account</p>
                <p className="text-xs font-semibold text-slate-800 truncate mt-0.5">{email}</p>
              </div>

              {/* New Password Field */}
              <div>
                <label className="block text-[13px] font-medium text-slate-600 mb-1.5" htmlFor="newPassword">
                  New Password
                </label>
                <div className="relative">
                  <input
                    className={`field-input w-full text-slate-800 text-sm rounded-xl py-2.5 pl-3.5 pr-9 ${
                      fieldErrors.newPassword ? "border-rose-300 bg-rose-50/40" : ""
                    }`}
                    id="newPassword"
                    name="newPassword"
                    type={showNewPassword ? "text" : "password"}
                    placeholder="Create a strong password"
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) => {
                      setNewPassword(e.target.value);
                      if (fieldErrors.newPassword) {
                        setFieldErrors((prev) => ({ ...prev, newPassword: "" }));
                      }
                    }}
                  />
                  <button
                    aria-label="Toggle new password visibility"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus:outline-none cursor-pointer"
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                  >
                    {showNewPassword ? (
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.6" viewBox="0 0 24 24">
                        <path d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" strokeLinecap="round" strokeLinejoin="round" />
                        <path d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    ) : (
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.6" viewBox="0 0 24 24">
                        <path d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    )}
                  </button>
                </div>
                {fieldErrors.newPassword && (
                  <p className="text-[11px] text-rose-600 font-medium mt-1">{fieldErrors.newPassword}</p>
                )}

                {/* Password Strength & Criteria Card */}
                <div className="mt-2.5 p-3 rounded-xl bg-slate-50/90 border border-slate-200/80 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500 font-medium">Password Strength:</span>
                    <span className={`font-semibold transition-colors duration-200 ${pwdAnalysis.strengthTextColor}`}>
                      {pwdAnalysis.strengthLabel}
                    </span>
                  </div>

                  {/* 4 Segmented Strength Indicator */}
                  <div className="grid grid-cols-4 gap-1.5 h-1.5 w-full">
                    {[0, 1, 2, 3].map((barIdx) => (
                      <div
                        key={barIdx}
                        className={`h-full rounded-full transition-all duration-300 ${
                          barIdx < pwdAnalysis.activeBars
                            ? pwdAnalysis.strengthColor
                            : "bg-slate-200"
                        }`}
                      />
                    ))}
                  </div>

                  {/* Password Conditions Checklist */}
                  <div className="pt-2 border-t border-slate-200/60">
                    <p className="text-[11px] font-semibold text-slate-600 mb-1.5 flex items-center gap-1">
                      <svg className="w-3.5 h-3.5 text-[#2563eb]" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                      </svg>
                      <span>To make it strong, include:</span>
                    </p>
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-2 gap-y-1">
                      {pwdAnalysis.conditions.map((cond) => (
                        <li
                          key={cond.id}
                          className={`flex items-center gap-1.5 text-[11px] transition-colors duration-150 ${
                            cond.met ? "text-brand-700 font-medium" : "text-slate-400"
                          }`}
                        >
                          {cond.met ? (
                            <svg className="w-3.5 h-3.5 text-[#2563eb] shrink-0" viewBox="0 0 20 20" fill="currentColor">
                              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                            </svg>
                          ) : (
                            <span className="w-3.5 h-3.5 flex items-center justify-center shrink-0">
                              <span className="w-1.5 h-1.5 rounded-full bg-slate-300" />
                            </span>
                          )}
                          <span>{cond.label}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              {/* Confirm Password Field */}
              <div>
                <label className="block text-[13px] font-medium text-slate-600 mb-1.5" htmlFor="confirmPassword">
                  Confirm Password
                </label>
                <div className="relative">
                  <input
                    className={`field-input w-full text-slate-800 text-sm rounded-xl py-2.5 pl-3.5 pr-9 ${
                      fieldErrors.confirmPassword ? "border-rose-300 bg-rose-50/40" : ""
                    }`}
                    id="confirmPassword"
                    name="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    placeholder="Re-enter your new password"
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      if (fieldErrors.confirmPassword) {
                        setFieldErrors((prev) => ({ ...prev, confirmPassword: "" }));
                      }
                    }}
                  />
                  <button
                    aria-label="Toggle confirm password visibility"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus:outline-none cursor-pointer"
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  >
                    {showConfirmPassword ? (
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.6" viewBox="0 0 24 24">
                        <path d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" strokeLinecap="round" strokeLinejoin="round" />
                        <path d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    ) : (
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.6" viewBox="0 0 24 24">
                        <path d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    )}
                  </button>
                </div>
                {confirmPassword && newPassword && (
                  <div className="flex items-center gap-1.5 mt-1.5 text-[11px]">
                    {newPassword === confirmPassword ? (
                      <span className="text-brand-700 font-medium flex items-center gap-1">
                        <svg className="w-3.5 h-3.5 text-[#2563eb]" viewBox="0 0 20 20" fill="currentColor">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                        Passwords match
                      </span>
                    ) : (
                      <span className="text-rose-500 font-medium flex items-center gap-1">
                        <svg className="w-3.5 h-3.5 text-rose-500" viewBox="0 0 20 20" fill="currentColor">
                          <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                        </svg>
                        Passwords do not match
                      </span>
                    )}
                  </div>
                )}
                {fieldErrors.confirmPassword && (
                  <p className="text-[11px] text-rose-600 font-medium mt-1">{fieldErrors.confirmPassword}</p>
                )}
              </div>

              <div className="pt-2">
                <button
                  className="w-full bg-[#2563eb] hover:bg-[#1e3a8a] active:scale-[0.99] text-white text-sm font-semibold py-3 px-4 rounded-xl shadow-[0_10px_24px_-8px_rgba(14,159,110,0.45)] transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60"
                  type="submit"
                  disabled={loading}
                >
                  {loading ? (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : null}
                  <span>{loading ? "Saving & Entering..." : "Set Password & Continue"}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsFirstTimeMode(false)}
                  className="w-full text-center text-xs text-slate-500 hover:text-slate-800 font-medium mt-3 transition-colors"
                >
                  ← Back to Login
                </button>
              </div>
            </>
          )}
        </form>
      </main>
    </div>
  );
}

function LoginSkeleton() {
  return (
    <div
      style={{ colorScheme: "light" }}
      className="login-root min-h-screen relative overflow-hidden font-sans text-[#0f1e3d] flex items-center justify-center p-4 sm:p-6 select-none"
    >
      <div className="light-beam-shaft" aria-hidden="true" />
      <div
        className="ambient-glow-orb top-[-10%] right-[15%] w-[450px] h-[450px] bg-brand-200/35"
        aria-hidden="true"
      />
      <div
        className="ambient-glow-orb bottom-[-10%] left-[10%] w-[500px] h-[500px] bg-sky-100/40"
        aria-hidden="true"
      />
      <main className="w-full max-w-[400px] glass-login-card rounded-[28px] px-7 py-8 sm:py-9 relative z-10">
        <div className="flex flex-col items-center justify-center mb-4">
          <div className="w-20 h-20 relative flex items-center justify-center">
            <img
              src={withBasePath("/logo.png")}
              alt="CITECH Learning Hub"
              className="w-full h-full object-contain"
            />
          </div>
        </div>
        <div className="h-7 w-40 bg-slate-200/50 rounded-lg mx-auto mb-2" />
        <div className="h-4 w-56 bg-slate-200/30 rounded-md mx-auto mb-6" />
        <div className="space-y-4">
          <div className="h-11 bg-slate-100/70 rounded-xl" />
          <div className="h-11 bg-slate-100/70 rounded-xl" />
          <div className="h-11 bg-brand-600/70 rounded-xl mt-6" />
        </div>
      </main>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<LoginSkeleton />}>
      <LoginForm />
    </Suspense>
  );
}


