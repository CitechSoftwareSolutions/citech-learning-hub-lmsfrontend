"use client";

import React, { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { resetPasswordApi } from "@/lib/auth-api";

import { withBasePath } from "@/lib/basePath";
function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");
    setFieldErrors({});

    if (!token) {
      setErrorMessage("Missing or invalid reset token. Please request a new password reset link.");
      return;
    }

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
      await resetPasswordApi({ token, newPassword });
      setSuccess(true);
    } catch (err: any) {
      setErrorMessage(err.message || "Failed to reset password. The link may have expired.");
    } finally {
      setLoading(false);
    }
  };

  const [logoUrl, setLogoUrl] = useState<string | null>(null);

  React.useEffect(() => {
    try {
      const saved = localStorage.getItem("citech_lms_logo");
      if (saved) setLogoUrl(saved);
    } catch (e) {}
  }, []);

  return (
    <div
      className="reset-pwd-root min-h-screen relative overflow-hidden font-sans text-[#0f1e3d] flex items-center justify-center p-4 sm:p-6 select-none"
      style={{ colorScheme: "light" }}
    >


      {/* Light Theme Specular Light Shaft & Ambient Glowing Orbs */}
      <div className="light-beam-shaft" aria-hidden="true" />
      <div
        className="ambient-glow-orb top-[-10%] right-[15%] w-[450px] h-[450px] bg-brand-200/35"
        aria-hidden="true"
      />
      <div
        className="ambient-glow-orb bottom-[-10%] left-[10%] w-[500px] h-[500px] bg-sky-100/40"
        aria-hidden="true"
      />

      {/* Main Glass Card */}
      <main className="entrance-anim w-full max-w-[420px] glass-pwd-card rounded-[28px] px-7 py-8 sm:py-9 relative z-10">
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

        {!token && !success ? (
          <div className="text-center py-2">
            <div className="w-14 h-14 bg-rose-50 text-rose-600 rounded-full flex items-center justify-center mx-auto mb-4 border border-rose-200">
              <svg className="w-7 h-7" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <h1 className="font-fraunces text-[22px] font-medium text-[#0f1e3d] tracking-tight">
              Invalid Reset Link
            </h1>
            <p className="text-[13px] text-slate-600 mt-2 mb-6">
              This password reset link is missing a valid security token or has expired.
            </p>
            <Link
              href="/forgot-password"
              className="inline-block w-full bg-[#2563eb] hover:bg-[#1e3a8a] text-white text-sm font-semibold py-3 px-4 rounded-xl shadow-[0_10px_24px_-8px_rgba(14,159,110,0.45)] transition-all duration-200 text-center"
            >
              Request New Reset Link
            </Link>
          </div>
        ) : !success ? (
          <>
            <h1 className="font-fraunces text-[24px] sm:text-[26px] font-medium text-[#0f1e3d] text-center tracking-tight">
              Reset Your Password
            </h1>
            <p className="text-center text-[13px] text-slate-500 mt-1.5 mb-6">
              Choose a secure new password for your account
            </p>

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
                    placeholder="At least 8 characters"
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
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
                    onChange={(e) => setConfirmPassword(e.target.value)}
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
                {fieldErrors.confirmPassword && (
                  <p className="text-[11px] text-rose-600 font-medium mt-1">{fieldErrors.confirmPassword}</p>
                )}
              </div>

              <button
                className="w-full bg-[#2563eb] hover:bg-[#1e3a8a] active:scale-[0.99] text-white text-sm font-semibold py-3 px-4 rounded-xl shadow-[0_10px_24px_-8px_rgba(14,159,110,0.45)] transition-all duration-200 mt-2 cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60"
                type="submit"
                disabled={loading}
              >
                {loading ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : null}
                <span>{loading ? "Updating password..." : "Update Password"}</span>
              </button>

              <div className="text-center pt-2">
                <Link
                  href="/login"
                  className="text-[13px] font-medium text-slate-500 hover:text-slate-800 transition-colors"
                >
                  ← Back to Login
                </Link>
              </div>
            </form>
          </>
        ) : (
          <div className="text-center py-2">
            <div className="w-14 h-14 bg-brand-50 text-[#2563eb] rounded-full flex items-center justify-center mx-auto mb-4 border border-brand-200">
              <svg className="w-7 h-7" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h2 className="font-fraunces text-[22px] font-medium text-[#0f1e3d] tracking-tight">
              Password Updated!
            </h2>
            <p className="text-[13px] text-slate-600 mt-2 mb-6">
              Your password has been successfully reset. You can now sign in using your new credentials.
            </p>

            <Link
              href={`/login?password=${encodeURIComponent(newPassword)}`}
              className="inline-block w-full bg-[#2563eb] hover:bg-[#1e3a8a] text-white text-sm font-semibold py-3 px-4 rounded-xl shadow-[0_10px_24px_-8px_rgba(14,159,110,0.45)] transition-all duration-200 text-center"
            >
              Sign In to Your Account &rarr;
            </Link>
          </div>
        )}
      </main>
    </div>
  );
}

function ResetPasswordSkeleton() {
  return (
    <div
      className="reset-pwd-root min-h-screen relative overflow-hidden font-sans text-[#0f1e3d] flex items-center justify-center p-4 sm:p-6 select-none"
      style={{ colorScheme: "light" }}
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
      <main className="w-full max-w-[420px] glass-pwd-card rounded-[28px] px-7 py-8 sm:py-9 relative z-10">
        <div className="flex flex-col items-center justify-center mb-4">
          <div className="w-20 h-20 relative flex items-center justify-center">
            <img
              src={withBasePath("/logo.png")}
              alt="CITECH Learning Hub"
              className="w-full h-full object-contain"
            />
          </div>
        </div>
        <div className="h-7 w-48 bg-slate-200/50 rounded-lg mx-auto mb-2" />
        <div className="h-4 w-60 bg-slate-200/30 rounded-md mx-auto mb-6" />
        <div className="space-y-4">
          <div className="h-11 bg-slate-100/70 rounded-xl" />
          <div className="h-11 bg-slate-100/70 rounded-xl" />
          <div className="h-11 bg-brand-600/70 rounded-xl mt-6" />
        </div>
      </main>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<ResetPasswordSkeleton />}>
      <ResetPasswordForm />
    </Suspense>
  );
}
