"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ADMIN_NAV_SECTIONS, NavItem } from "../../config/adminNavigation";
import { GraduationCapIcon, ChevronRightIcon, LogOutIcon } from "../ui/Icons";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { SignOutConfirmationModal } from "../ui/SignOutConfirmationModal";

interface AdminSidebarProps {
  mobileMenuOpen: boolean;
  onCloseMobileMenu: () => void;
  /** Desktop-only icon rail. The mobile drawer ignores this entirely. */
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
}

export function AdminSidebar({
  mobileMenuOpen,
  onCloseMobileMenu,
  isCollapsed = false,
  onToggleCollapse,
}: AdminSidebarProps) {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const [showSignOutModal, setShowSignOutModal] = useState(false);

  // Close mobile drawer on Escape key press
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && mobileMenuOpen) {
        onCloseMobileMenu();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileMenuOpen, onCloseMobileMenu]);

  function isItemActive(itemHref: string): boolean {
    if (pathname === itemHref) return true;
    if (itemHref !== "/admin" && pathname.startsWith(itemHref + "/")) return true;
    return false;
  }

  function renderNavItem(item: NavItem, isMobile = false) {
    const isActive = isItemActive(item.href);
    const Icon = item.icon;
    // The icon rail is desktop-only; the mobile drawer always shows full labels.
    const collapsed = !isMobile && isCollapsed;

    if (!item.isImplemented) {
      return (
        <div
          key={item.label}
          role="link"
          aria-disabled="true"
          title={`${item.label} module is upcoming`}
          className={`flex items-center rounded-lg font-medium text-slate-400 dark:text-slate-600 cursor-not-allowed select-none transition-colors ${
            collapsed ? "justify-center px-0 py-2.5" : "justify-between px-3 py-2.5"
          } ${isMobile ? "text-sm" : "text-xs"}`}
        >
          <div className={`flex items-center ${collapsed ? "" : "gap-2.5"}`}>
            <Icon className={`w-4 h-4 text-slate-300 dark:text-slate-600 ${isMobile ? "w-4.5 h-4.5" : ""}`} />
            {!collapsed && <span>{item.label}</span>}
          </div>
          {!collapsed && (
            <span className="text-[10px] px-1.5 py-0.5 rounded font-medium bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500">
              {item.badge || "Upcoming"}
            </span>
          )}
        </div>
      );
    }

    return (
      <Link
        key={item.label}
        href={item.href}
        onClick={() => {
          if (isMobile) onCloseMobileMenu();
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
              isActive ? "bg-brand-200/70 dark:bg-brand-900/60 text-brand-900 dark:text-brand-200" : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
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
      {/* Desktop Sidebar - Left-docked, sticky, full height below header */}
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

        <nav className={`space-y-4 flex-1 pb-4 ${isCollapsed ? "px-2 pt-1" : "px-4 pt-1"}`}>
          {ADMIN_NAV_SECTIONS.map((section) => (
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

        {/* Desktop Sidebar Footer with Admin Profile & Sign Out */}
        <div className="p-3 border-t border-slate-100 dark:border-slate-800 space-y-2 shrink-0">
          <Link
            href="/admin/settings"
            title={isCollapsed ? user?.fullName || "Administrator" : undefined}
            className={`flex items-center p-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors group ${
              isCollapsed ? "justify-center" : "gap-2.5"
            }`}
          >
            {user?.profileImage ? (
              <div className="w-8 h-8 rounded-full overflow-hidden border border-slate-200 dark:border-slate-700 shadow-xs shrink-0">
                <img
                  src={user.profileImage}
                  alt={user.fullName || "Admin"}
                  className="w-full h-full object-cover"
                />
              </div>
            ) : (
              <div className="w-8 h-8 rounded-full bg-brand-100 dark:bg-brand-950/60 text-brand-800 dark:text-brand-400 font-bold text-xs flex items-center justify-center border border-brand-200 dark:border-brand-800 shrink-0">
                {user?.fullName ? user.fullName.charAt(0).toUpperCase() : "A"}
              </div>
            )}
            {!isCollapsed && (
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 group-hover:text-brand-800 dark:group-hover:text-brand-400 truncate">
                  {user?.fullName || "Administrator"}
                </p>
                <p className="text-[10px] text-slate-400 dark:text-slate-500 truncate">{user?.email || "admin@citech.example"}</p>
              </div>
            )}
          </Link>

          <button
            type="button"
            onClick={() => setShowSignOutModal(true)}
            title={isCollapsed ? "Sign Out" : undefined}
            aria-label="Sign Out"
            className={`w-full flex items-center py-2 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-rose-700 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer ${
              isCollapsed ? "justify-center px-0" : "gap-2.5 px-3 text-left"
            }`}
          >
            <LogOutIcon className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0" />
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
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800 mb-3">
              <div className="flex items-center gap-2">
                {user?.profileImage ? (
                  <div className="w-7 h-7 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 shadow-xs shrink-0">
                    <img
                      src={user.profileImage}
                      alt={user.fullName || "Admin"}
                      className="w-full h-full object-cover"
                    />
                  </div>
                ) : (
                  <div className="w-7 h-7 rounded bg-brand-700 flex items-center justify-center text-white">
                    <GraduationCapIcon className="w-4 h-4" />
                  </div>
                )}
                <span className="font-bold text-sm text-slate-900 dark:text-white">CITECH LMS</span>
              </div>
              <button
                type="button"
                onClick={onCloseMobileMenu}
                className="p-1.5 rounded-lg text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Close navigation"
              >
                <ChevronRightIcon className="w-5 h-5" />
              </button>
            </div>

            <nav className="space-y-4 flex-1">
              {ADMIN_NAV_SECTIONS.map((section) => (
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

            {/* Mobile Drawer Footer with Profile & Sign Out */}
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 mt-4 space-y-2">
              <Link
                href="/admin/settings"
                onClick={onCloseMobileMenu}
                className="flex items-center gap-2.5 p-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700"
              >
                {user?.profileImage ? (
                  <div className="w-8 h-8 rounded-full overflow-hidden border border-slate-200 dark:border-slate-700 shadow-xs shrink-0">
                    <img
                      src={user.profileImage}
                      alt={user.fullName || "Admin"}
                      className="w-full h-full object-cover"
                    />
                  </div>
                ) : (
                  <div className="w-8 h-8 rounded-full bg-brand-100 dark:bg-brand-950/60 text-brand-800 dark:text-brand-400 font-bold text-xs flex items-center justify-center shrink-0">
                    {user?.fullName ? user.fullName.charAt(0).toUpperCase() : "A"}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                    {user?.fullName || "Administrator"}
                  </p>
                  <p className="text-[10px] text-slate-400 dark:text-slate-500 truncate">{user?.email || "admin@citech.example"}</p>
                </div>
              </Link>

              <button
                type="button"
                onClick={() => {
                  onCloseMobileMenu();
                  setShowSignOutModal(true);
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-semibold text-slate-600 dark:text-slate-400 hover:text-rose-700 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors text-left cursor-pointer"
              >
                <LogOutIcon className="w-4.5 h-4.5 text-slate-400 dark:text-slate-500" />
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
        message="Are you sure you want to sign out of the Administrator Portal?"
      />
    </>
  );
}
