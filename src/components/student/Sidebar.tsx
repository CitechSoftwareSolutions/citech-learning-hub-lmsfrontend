"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  BookOpen,
  GraduationCap,
  Settings,
  LogOut,
  CreditCard,
  Sparkles,
  Presentation,
  BarChart3,
  ChevronRight,
  MessageSquare,
  Megaphone,
  FileText,
  PanelLeftClose,
  PanelLeftOpen,
  Video,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { SignOutConfirmationModal } from "@/components/ui/SignOutConfirmationModal";
import { fetchPublicBrandingApi } from "@/lib/auth-api";

interface StudentNavSection {
  title: string;
  items: {
    href: string;
    label: string;
    icon: React.ElementType;
    badge?: string;
  }[];
}

const STUDENT_NAV_SECTIONS: StudentNavSection[] = [
  {
    title: "Overview",
    items: [
      { href: "/student/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { href: "/student/live", label: "Live Classes", icon: Video },
      { href: "/student/explore", label: "Courses & Workshops", icon: Sparkles },
    ],
  },
  {
    title: "Academic & Learning",
    items: [
      { href: "/student/learn", label: "Lectures & Recordings", icon: BookOpen },
      { href: "/student/materials", label: "Course Materials", icon: FileText },
      { href: "/student/practice-questions", label: "Practice Questions", icon: GraduationCap },
      { href: "/student/workshops", label: "Workshops", icon: Presentation },
      { href: "/student/feedback", label: "Feedback", icon: MessageSquare },
      { href: "/student/announcements", label: "Announcements", icon: Megaphone },
    ],
  },
  {
    title: "Finance & Analytics",
    items: [
      { href: "/student/payments", label: "Payments", icon: CreditCard },
      { href: "/student/analytics", label: "Learning Analytics", icon: BarChart3 },
    ],
  },
  {
    title: "Platform & Settings",
    items: [
      { href: "/student/settings", label: "Settings", icon: Settings },
    ],
  },
];

interface StudentSidebarProps {
  mobileMenuOpen?: boolean;
  onCloseMobileMenu?: () => void;
  /** Desktop-only icon rail. The mobile drawer ignores this entirely. */
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
}

export const StudentSidebar: React.FC<StudentSidebarProps> = ({
  mobileMenuOpen = false,
  onCloseMobileMenu,
  isCollapsed = false,
  onToggleCollapse,
}) => {
  const pathname = usePathname();
  const [showSignOutModal, setShowSignOutModal] = useState(false);
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const { logout } = useAuth();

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

  // Close mobile drawer on Escape key press
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && mobileMenuOpen && onCloseMobileMenu) {
        onCloseMobileMenu();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileMenuOpen, onCloseMobileMenu]);

  function isItemActive(itemHref: string): boolean {
    if (pathname === itemHref) return true;
    if (itemHref !== "/student/dashboard" && pathname.startsWith(itemHref + "/")) return true;
    return false;
  }

  function renderNavItem(
    item: { href: string; label: string; icon: React.ElementType; badge?: string },
    isMobile = false
  ) {
    const isActive = isItemActive(item.href);
    const Icon = item.icon;
    // The icon rail is desktop-only; the mobile drawer always shows full labels.
    const collapsed = !isMobile && isCollapsed;

    return (
      <Link
        key={item.href}
        href={item.href}
        onClick={() => {
          if (isMobile && onCloseMobileMenu) onCloseMobileMenu();
        }}
        title={collapsed ? item.label : undefined}
        className={`flex items-center rounded-lg font-medium transition-all ${
          collapsed ? "justify-center px-0 py-2.5" : "justify-between px-3 py-2.5"
        } ${isMobile ? "text-sm" : "text-xs"} ${
          isActive
            ? `bg-brand-50 dark:bg-brand-950/50 text-brand-900 dark:text-brand-300 font-semibold shadow-2xs border-l-3 border-brand-700 dark:border-brand-500 ${
                isMobile ? "" : "rounded-l-none"
              }`
            : "text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-200"
        }`}
      >
        <div className={`flex items-center ${collapsed ? "" : "gap-2.5"}`}>
          <Icon
            className={`w-4 h-4 ${isMobile ? "w-4.5 h-4.5" : ""} ${
              isActive ? "text-brand-700 dark:text-brand-400" : "text-slate-400 dark:text-slate-500"
            }`}
          />
          {!collapsed && <span>{item.label}</span>}
        </div>
        {item.badge && !collapsed && (
          <span
            className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${
              isActive
                ? "bg-brand-200/70 dark:bg-brand-900/60 text-brand-900 dark:text-brand-200"
                : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
            }`}
          >
            {item.badge}
          </span>
        )}
      </Link>
    );
  }

  return (
    <>
      {/* Desktop Sidebar - Left-docked, sticky, full height below header matching AdminSidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 bg-white dark:bg-slate-900 border-r border-slate-200/90 dark:border-slate-800 sticky top-16 h-[calc(100vh-4rem)] overflow-y-auto overflow-x-hidden transition-[width,background-color,border-color] duration-300 ease-in-out ${
          isCollapsed ? "w-20" : "w-60"
        }`}
      >
        {/* Collapse toggle — top of the sidebar, above all nav content */}
        <div
          className={`flex items-center px-3 pt-3 pb-1 shrink-0 ${
            isCollapsed ? "justify-center" : "justify-end"
          }`}
        >
          <button
            type="button"
            onClick={() => onToggleCollapse?.()}
            aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!isCollapsed}
            title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="p-1.5 rounded-lg text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            {isCollapsed ? (
              <PanelLeftOpen className="w-4.5 h-4.5" />
            ) : (
              <PanelLeftClose className="w-4.5 h-4.5" />
            )}
          </button>
        </div>

        {/* Navigation Sections */}
        <nav className={`space-y-4 flex-1 pb-4 ${isCollapsed ? "px-2 pt-1" : "px-4 pt-1"}`}>
          {STUDENT_NAV_SECTIONS.map((section) => (
            <div key={section.title} className="space-y-1">
              {isCollapsed ? (
                <div className="mx-auto w-6 border-t border-slate-200/80 dark:border-slate-700/70 my-2" />
              ) : (
                <div className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  {section.title}
                </div>
              )}
              <div className="space-y-0.5">
                {section.items.map((item) => renderNavItem(item, false))}
              </div>
            </div>
          ))}
        </nav>

        {/* Sidebar Footer with Sign Out */}
        <div className="p-3 border-t border-slate-100 dark:border-slate-800 space-y-1 shrink-0">
          <button
            type="button"
            onClick={() => setShowSignOutModal(true)}
            title={isCollapsed ? "Sign Out" : undefined}
            aria-label="Sign Out"
            className={`w-full flex items-center py-2 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-rose-700 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer ${
              isCollapsed ? "justify-center px-0" : "gap-2.5 px-3 text-left"
            }`}
          >
            <LogOut className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0" />
            {!isCollapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity"
            onClick={onCloseMobileMenu}
          />
          <div className="relative w-72 bg-white dark:bg-slate-900 h-full shadow-2xl border-r border-slate-100 dark:border-slate-800 flex flex-col p-4 z-10 overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800 mb-3 shrink-0">
              <div className="flex items-center gap-2.5">
                {logoUrl ? (
                  <div className="w-8 h-8 rounded-lg overflow-hidden bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center p-0.5 shrink-0 shadow-2xs">
                    <img src={logoUrl} alt="LMS Logo" className="w-full h-full object-contain" />
                  </div>
                ) : (
                  <div className="w-8 h-8 rounded-lg bg-brand-700 flex items-center justify-center text-white shrink-0">
                    <GraduationCap className="w-4 h-4" />
                  </div>
                )}
                <div className="flex flex-col">
                  <span className="font-bold text-xs text-slate-900 dark:text-white leading-tight flex items-center gap-1">
                    CITECH LMS
                    <span className="text-[9px] px-1 py-0.2 bg-brand-100 dark:bg-brand-950/60 text-brand-800 dark:text-brand-400 font-semibold rounded uppercase">
                      Student
                    </span>
                  </span>
                  <span className="text-[10px] text-slate-400 dark:text-slate-500">CITECH Learning Hub</span>
                </div>
              </div>
              <button
                type="button"
                onClick={onCloseMobileMenu}
                className="p-1.5 rounded-lg text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="Close navigation"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>

            <nav className="space-y-4 flex-1 overflow-y-auto">
              {STUDENT_NAV_SECTIONS.map((section) => (
                <div key={section.title} className="space-y-1">
                  <div className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    {section.title}
                  </div>
                  <div className="space-y-0.5">
                    {section.items.map((item) => renderNavItem(item, true))}
                  </div>
                </div>
              ))}
            </nav>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 shrink-0">
              <button
                type="button"
                onClick={() => setShowSignOutModal(true)}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-rose-700 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors text-left cursor-pointer"
              >
                <LogOut className="w-4 h-4 text-slate-400 dark:text-slate-500" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sign Out Confirmation Modal */}
      <SignOutConfirmationModal
        isOpen={showSignOutModal}
        onClose={() => setShowSignOutModal(false)}
        onConfirm={async () => {
          await logout();
        }}
        title="Sign Out Confirmation"
        message="Are you sure you want to sign out of the Student Portal?"
      />
    </>
  );
};

export default StudentSidebar;
