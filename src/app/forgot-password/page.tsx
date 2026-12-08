"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { forgotPasswordApi, verifyOtpApi, resetPasswordApi } from "@/lib/auth-api";

import { withBasePath } from "@/lib/basePath";
type Step = "EMAIL" | "OTP" | "PASSWORD" | "SUCCESS";

export default function ForgotPasswordPage() {
  const [step, setStep] = useState<Step>("EMAIL");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [resetToken, setResetToken] = useState("");

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  // Resend OTP countdown
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  // Step 1: Request OTP
  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");
    setFieldErrors({});

    if (!email.trim()) {
      setFieldErrors({ email: "Please enter your email address" });
      return;
    }

    try {
      setLoading(true);
      await forgotPasswordApi(email.trim());
      setStep("OTP");
      setResendCooldown(60);
    } catch (err: any) {
      setErrorMessage(err.message || "Failed to send verification code. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Resend OTP
  const handleResendOtp = async () => {
    if (resendCooldown > 0 || loading) return;
    setErrorMessage("");
    try {
      setLoading(true);
      await forgotPasswordApi(email.trim());
      setResendCooldown(60);
    } catch (err: any) {
      setErrorMessage(err.message || "Failed to resend verification code.");
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Verify OTP
  const handleOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");
    setFieldErrors({});

    const cleanOtp = otp.trim();
    if (!cleanOtp || cleanOtp.length !== 6) {
      setFieldErrors({ otp: "Please enter the complete 6-digit code" });
      return;
    }

    try {
      setLoading(true);
      const res = await verifyOtpApi({ email: email.trim(), otp: cleanOtp });
      setResetToken(res.resetToken);
      setStep("PASSWORD");
    } catch (err: any) {
      setErrorMessage(err.message || "Invalid or expired verification code.");
    } finally {
      setLoading(false);
    }
  };

  // Step 3: Set New Password
  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");
    setFieldErrors({});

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
      await resetPasswordApi({ token: resetToken, newPassword });
      setStep("SUCCESS");
    } catch (err: any) {
      setErrorMessage(err.message || "Failed to reset password. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const [logoUrl, setLogoUrl] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("citech_lms_logo");
      if (saved) setLogoUrl(saved);
    } catch (e) {}
  }, []);

  return (
    <div
      className="forgot-pwd-root min-h-screen relative overflow-hidden font-sans text-[#0f1e3d] flex items-center justify-center p-4 sm:p-6 select-none"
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

        {/* ============================================================ */}
        {/* STEP 1: EMAIL INPUT */}
        {/* ============================================================ */}
        {step === "EMAIL" && (
          <>
            <h1 className="font-fraunces text-[24px] sm:text-[26px] font-medium text-[#0f1e3d] text-center tracking-tight">
              Forgot password?
            </h1>
            <p className="text-center text-[13px] text-slate-500 mt-1.5 mb-6">
              Enter your email address and we&apos;ll send you a 6-digit verification code.
            </p>

            <form className="space-y-4" onSubmit={handleEmailSubmit}>
              <div>
                <label className="block text-[13px] font-medium text-slate-600 mb-1.5" htmlFor="email">
                  Email Address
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

              <button
                className="w-full bg-[#2563eb] hover:bg-[#1e3a8a] active:scale-[0.99] text-white text-sm font-semibold py-3 px-4 rounded-xl shadow-[0_10px_24px_-8px_rgba(14,159,110,0.45)] transition-all duration-200 mt-2 cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60"
                type="submit"
                disabled={loading}
              >
                {loading ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : null}
                <span>{loading ? "Sending code..." : "Send Verification Code"}</span>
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
        )}

        {/* ============================================================ */}
        {/* STEP 2: 6-DIGIT OTP VERIFICATION */}
        {/* ============================================================ */}
        {step === "OTP" && (
          <>
            <div className="flex items-center justify-center gap-1.5 mb-1 text-[#2563eb] bg-brand-50 w-fit mx-auto px-3 py-1 rounded-full text-xs font-semibold">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
              <span>Step 2 of 3</span>
            </div>
            <h1 className="font-fraunces text-[24px] sm:text-[26px] font-medium text-[#0f1e3d] text-center tracking-tight">
              Enter Verification Code
            </h1>
            <p className="text-center text-[13px] text-slate-500 mt-1 mb-5">
              We sent a 6-digit code to <strong className="text-slate-700">{email}</strong>
            </p>

            <form className="space-y-4" onSubmit={handleOtpSubmit}>
              <div>
                <label className="block text-[13px] font-medium text-slate-600 mb-1.5 text-center" htmlFor="otp">
                  6-Digit OTP Code
                </label>
                <input
                  className={`field-input otp-input w-full text-slate-800 rounded-xl py-3 px-3 ${
                    fieldErrors.otp ? "border-rose-300 bg-rose-50/40" : ""
                  }`}
                  id="otp"
                  name="otp"
                  type="text"
                  maxLength={6}
                  placeholder="••••••"
                  autoComplete="one-time-code"
                  value={otp}
                  onChange={(e) => {
                    const val = e.target.value.replace(/\D/g, "");
                    setOtp(val);
                  }}
                  autoFocus
                />
                {fieldErrors.otp && (
                  <p className="text-[11px] text-rose-600 font-medium mt-1 text-center">{fieldErrors.otp}</p>
                )}
              </div>

              <button
                className="w-full bg-[#2563eb] hover:bg-[#1e3a8a] active:scale-[0.99] text-white text-sm font-semibold py-3 px-4 rounded-xl shadow-[0_10px_24px_-8px_rgba(14,159,110,0.45)] transition-all duration-200 mt-1 cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60"
                type="submit"
                disabled={loading}
              >
                {loading ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : null}
                <span>{loading ? "Verifying..." : "Verify Code & Continue"}</span>
              </button>

              <div className="flex items-center justify-between pt-2 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setStep("EMAIL");
                    setOtp("");
                  }}
                  className="text-slate-500 hover:text-slate-800 font-medium transition-colors"
                >
                  ← Change Email
                </button>

                <button
                  type="button"
                  onClick={handleResendOtp}
                  disabled={resendCooldown > 0 || loading}
                  className="text-[#2563eb] hover:text-[#1e3a8a] font-semibold disabled:text-slate-400 disabled:cursor-not-allowed transition-colors"
                >
                  {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : "Resend Code"}
                </button>
              </div>
            </form>
          </>
        )}

        {/* ============================================================ */}
        {/* STEP 3: CREATE NEW PASSWORD */}
        {/* ============================================================ */}
        {step === "PASSWORD" && (
          <>
            <div className="flex items-center justify-center gap-1.5 mb-1 text-[#2563eb] bg-brand-50 w-fit mx-auto px-3 py-1 rounded-full text-xs font-semibold">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
              <span>Code Verified</span>
            </div>
            <h1 className="font-fraunces text-[24px] sm:text-[26px] font-medium text-[#0f1e3d] text-center tracking-tight">
              Create New Password
            </h1>
            <p className="text-center text-[13px] text-slate-500 mt-1 mb-5">
              Choose a strong password for your account
            </p>

            <form className="space-y-4" onSubmit={handlePasswordSubmit}>
              {/* New Password */}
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

              {/* Confirm Password */}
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
                    placeholder="Re-enter your password"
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
                <span>{loading ? "Saving..." : "Update Password"}</span>
              </button>
            </form>
          </>
        )}

        {/* ============================================================ */}
        {/* STEP 4: SUCCESS */}
        {/* ============================================================ */}
        {step === "SUCCESS" && (
          <div className="text-center py-2">
            <div className="w-14 h-14 bg-brand-50 text-[#2563eb] rounded-full flex items-center justify-center mx-auto mb-4 border border-brand-200">
              <svg className="w-7 h-7" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h2 className="font-fraunces text-[22px] font-medium text-[#0f1e3d] tracking-tight">
              Password Changed!
            </h2>
            <p className="text-[13px] text-slate-600 mt-2 mb-6 leading-relaxed">
              Your password has been successfully reset. You can now sign in to the portal using your new password.
            </p>

            <Link
              href={`/login?email=${encodeURIComponent(email)}&password=${encodeURIComponent(newPassword)}`}
              className="inline-block w-full bg-[#2563eb] hover:bg-[#1e3a8a] text-white text-sm font-semibold py-3 px-4 rounded-xl shadow-[0_10px_24px_-8px_rgba(14,159,110,0.45)] transition-all duration-200 text-center cursor-pointer"
            >
              Sign In to Your Account &rarr;
            </Link>
          </div>
        )}
      </main>
    </div>
  );
}
