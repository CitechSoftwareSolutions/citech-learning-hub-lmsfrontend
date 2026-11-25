"use client";

import React, { useState } from "react";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { AdminHeader } from "@/components/layout/AdminHeader";
import { AdminSidebar } from "@/components/layout/AdminSidebar";
import { AdminThemeSync } from "@/components/admin/AdminThemeSync";

export default function AdminAppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  /**
   * Desktop sidebar collapse. Held in the layout, which Next.js keeps mounted
   * while navigating between /admin routes, so the choice survives page
   * changes. Intentionally not persisted to storage — a full reload restores
   * the expanded default.
   */
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  return (
    <ProtectedRoute allowedRoles={["ADMIN"]}>
      <AdminThemeSync />
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col font-sans antialiased text-slate-800 dark:text-slate-100 transition-colors">
        {/* Top Header */}
        <AdminHeader
          onToggleMobileMenu={() => setMobileMenuOpen((prev) => !prev)}
          isMobileMenuOpen={mobileMenuOpen}
        />

        {/* App Body - Left-Docked Sidebar + Fluid Main Content */}
        <div className="flex flex-1 w-full min-h-[calc(100vh-4rem)]">
          <AdminSidebar
            mobileMenuOpen={mobileMenuOpen}
            onCloseMobileMenu={() => setMobileMenuOpen(false)}
            isCollapsed={isSidebarCollapsed}
            onToggleCollapse={() => setIsSidebarCollapsed((prev) => !prev)}
          />

          {/* Main Content Region */}
          <main className="flex-1 min-w-0 bg-slate-50 dark:bg-slate-950 p-4 sm:p-6 lg:p-8 transition-colors">
            <div className="w-full max-w-[1600px] mx-auto">
              {children}
            </div>
          </main>
        </div>
      </div>
    </ProtectedRoute>
  );
}
