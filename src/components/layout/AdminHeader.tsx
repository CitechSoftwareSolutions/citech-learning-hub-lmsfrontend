"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { GraduationCapIcon, BellIcon, ShieldCheckIcon } from "../ui/Icons";
import { useAuth } from "@/context/AuthContext";
import { fetchPublicBrandingApi } from "@/lib/auth-api";

interface AdminHeaderProps {
  onToggleMobileMenu: () => void;
  isMobileMenuOpen?: boolean;
}

export function AdminHeader({ onToggleMobileMenu, isMobileMenuOpen }: AdminHeaderProps) {
  const { user } = useAuth();
  const [logoUrl, setLogoUrl] = useState<string | null>(null);

  useEffect(() => {
    const updateLogo = () => {
      try {
        const saved = localStorage.getItem("citech_lms_logo");
        setLogoUrl(saved || null);
      } catch (e) {}
    };
    updateLogo();

    fetchPublicBrandingApi().then((branding) => {
      if (branding?.logoUrl) {
        setLogoUrl(branding.logoUrl);
      }
    });

    window.addEventListener("citech_logo_updated", updateLogo);
    return () => window.removeEventListener("citech_logo_updated", updateLogo);
  }, []);

  return (
    <header className="sticky top-0 z-40 w-full bg-white dark:bg-slate-900 border-b border-slate-200/90 dark:border-slate-800 shadow-2xs transition-colors">
      <div className="w-full px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Logo & Platform Brand */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onToggleMobileMenu}
            className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-600/30 cursor-pointer"
            aria-label="Toggle navigation"
            aria-expanded={isMobileMenuOpen}
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>

          <Link href="/admin/dashboard" className="flex items-center gap-2.5 group">
            {logoUrl ? (
              <div className="w-9 h-9 rounded-lg overflow-hidden bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center p-1 shadow-xs shrink-0">
                <img src={logoUrl} alt="LMS Logo" className="w-full h-full object-contain" />
              </div>
            ) : (
              <div className="w-9 h-9 rounded-lg bg-brand-700 flex items-center justify-center text-white shadow-xs group-hover:bg-brand-800 transition-colors shrink-0">
                <GraduationCapIcon className="w-5 h-5" />
              </div>
            )}
            <div className="flex flex-col">
              <span className="text-sm font-bold text-slate-900 dark:text-white tracking-tight leading-tight flex items-center gap-1.5">
                CITECH LMS
                <span className="text-[10px] px-1.5 py-0.2 bg-brand-100 dark:bg-brand-950/60 text-brand-800 dark:text-brand-400 font-semibold rounded uppercase tracking-wider border border-brand-200 dark:border-brand-800">
                  Admin
                </span>
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium leading-none mt-0.5">
                CITECH Learning Hub
              </span>
            </div>
          </Link>
        </div>

        {/* Right Header Controls */}
        <div className="flex items-center gap-3 sm:gap-4">
          <button
            type="button"
            aria-label="Notifications"
            className="relative p-2 text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
          >
            <BellIcon className="w-4.5 h-4.5" />
          </button>

          <div className="h-6 w-px bg-slate-200 dark:bg-slate-800" />

          <div className="flex items-center gap-2 pl-1">
            <div className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-medium text-xs flex items-center justify-center border border-slate-200 dark:border-slate-700">
              <ShieldCheckIcon className="w-4 h-4 text-slate-500 dark:text-slate-400" />
            </div>
            <div className="hidden sm:flex flex-col text-left">
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 leading-tight">Admin Portal</span>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
