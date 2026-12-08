"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { GraduationCap, Bell } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useSystemDateFormat } from "@/lib/date-utils";
import {
  fetchStudentDashboardApi,
  markNotificationReadApi,
  markAllNotificationsReadApi,
} from "@/lib/student-dashboard-api";

import { fetchPublicBrandingApi } from "@/lib/auth-api";

interface StudentHeaderProps {
  onToggleMobileMenu: () => void;
  isMobileMenuOpen?: boolean;
}

export function StudentHeader({ onToggleMobileMenu, isMobileMenuOpen }: StudentHeaderProps) {
  const { user } = useAuth();
  const { formatDateTime } = useSystemDateFormat();
  const [logoUrl, setLogoUrl] = useState<string | null>(null);

  // Notifications state
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const updateLogo = () => {
      try {
        const saved = localStorage.getItem("citech_lms_logo");
        setLogoUrl(saved || null);
      } catch (e) {}
    };
    updateLogo();

    // Fetch latest institutional branding directly from database
    fetchPublicBrandingApi().then((branding) => {
      if (branding?.logoUrl) {
        setLogoUrl(branding.logoUrl);
      }
    });

    window.addEventListener("citech_logo_updated", updateLogo);
    return () => window.removeEventListener("citech_logo_updated", updateLogo);
  }, []);

  // Fetch notifications
  useEffect(() => {
    fetchStudentDashboardApi()
      .then((data) => {
        if (data?.notifications) {
          setNotifications(data.notifications);
          setUnreadCount(data.unreadNotificationCount ?? 0);
        }
      })
      .catch(() => {});
  }, []);

  // Close notifications on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setNotifOpen(false);
      }
    }
    if (notifOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [notifOpen]);

  const handleMarkNotification = async (notifId: number) => {
    try {
      await markNotificationReadApi(notifId);
      setNotifications((prev) =>
        prev.map((n) => (n.id === notifId ? { ...n, isRead: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (e) {}
  };

  const handleMarkAllNotifications = async () => {
    try {
      await markAllNotificationsReadApi();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch (e) {}
  };

  const displayName = user?.fullName || "Student";
  const initial = displayName.charAt(0).toUpperCase();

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

          <Link href="/student/dashboard" className="flex items-center gap-2.5 group">
            {logoUrl ? (
              <div className="w-9 h-9 rounded-lg overflow-hidden bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center p-1 shadow-xs shrink-0">
                <img src={logoUrl} alt="LMS Logo" className="w-full h-full object-contain" />
              </div>
            ) : (
              <div className="w-9 h-9 rounded-lg bg-brand-700 flex items-center justify-center text-white shadow-xs group-hover:bg-brand-800 transition-colors shrink-0">
                <GraduationCap className="w-5 h-5" />
              </div>
            )}
            <div className="flex flex-col">
              <span className="text-sm font-bold text-slate-900 dark:text-white tracking-tight leading-tight flex items-center gap-1.5">
                CITECH LMS
                <span className="text-[10px] px-1.5 py-0.2 bg-brand-100 dark:bg-brand-950/60 text-brand-800 dark:text-brand-400 font-semibold rounded uppercase tracking-wider border border-brand-200 dark:border-brand-800">
                  Student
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
          {/* Notifications */}
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={() => setNotifOpen(!notifOpen)}
              aria-label="Notifications"
              className="relative p-2 text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
            >
              <Bell className="w-4.5 h-4.5" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </button>

            {/* Notification Popover Dropdown */}
            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xl z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
                <div className="p-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/70 dark:bg-slate-800/70">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-xs text-slate-800 dark:text-slate-200">Notifications</span>
                    {unreadCount > 0 && (
                      <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border border-rose-100 dark:border-rose-900">
                        {unreadCount} unread
                      </span>
                    )}
                  </div>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={handleMarkAllNotifications}
                      className="text-[11px] font-semibold text-[#1d4ed8] dark:text-brand-400 hover:underline cursor-pointer"
                    >
                      Mark all as read
                    </button>
                  )}
                </div>

                <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                  {notifications.length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-400 dark:text-slate-500">
                      You&apos;re all caught up. No notifications.
                    </div>
                  ) : (
                    notifications.map((notif) => (
                      <div
                        key={notif.id}
                        onClick={() => !notif.isRead && handleMarkNotification(notif.id)}
                        className={`p-3.5 transition-colors cursor-pointer flex items-start gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/60 ${
                          !notif.isRead ? "bg-brand-50/30 dark:bg-brand-950/30" : ""
                        }`}
                      >
                        <div
                          className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                            !notif.isRead ? "bg-[#1d4ed8] dark:bg-brand-400" : "bg-transparent"
                          }`}
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 leading-snug">
                            {notif.title}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 mt-0.5">
                            {notif.message}
                          </p>
                          <span className="text-[10px] text-slate-400 dark:text-slate-500 mt-1 block">
                            {formatDateTime(notif.createdAt)}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Full announcement history, with attachments */}
                <Link
                  href="/student/announcements"
                  onClick={() => setNotifOpen(false)}
                  className="block p-3 text-center text-[11px] font-semibold text-[#1d4ed8] dark:text-brand-400 border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/70 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  View all announcements
                </Link>
              </div>
            )}
          </div>

          <div className="h-6 w-px bg-slate-200 dark:bg-slate-800" />

          {/* Profile Widget */}
          <Link
            href="/student/settings"
            className="flex items-center gap-2 pl-1 group hover:opacity-90 transition-opacity focus:outline-none"
            title="View Profile & Settings"
            aria-label="View Profile & Settings"
          >
            {user?.profileImage ? (
              <div className="w-8 h-8 rounded-full overflow-hidden bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-2xs shrink-0">
                <img
                  src={user.profileImage}
                  alt={displayName}
                  className="w-full h-full object-cover"
                />
              </div>
            ) : (
              <div className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-medium text-xs flex items-center justify-center border border-slate-200 dark:border-slate-700 shrink-0">
                <span className="font-bold text-xs text-brand-700 dark:text-brand-400">{initial}</span>
              </div>
            )}
            <div className="hidden sm:flex flex-col text-left">
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 leading-tight group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors truncate max-w-[140px]">
                {displayName}
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium leading-none mt-0.5 truncate max-w-[140px]">
                {user?.student?.studentCode || "Student Portal"}
              </span>
            </div>
          </Link>
        </div>
      </div>
    </header>
  );
}
