"use client";

import React, { useState } from "react";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { StudentHeader } from "@/components/student/StudentHeader";
import { StudentSidebar } from "@/components/student/Sidebar";
import { StudentThemeSync } from "@/components/student/StudentThemeSync";
import { LmsAccessGate } from "@/components/student/LmsAccessGate";

export default function StudentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  /**
   * Desktop sidebar collapse. Held in the layout, which Next.js keeps mounted
   * while navigating between /student routes, so the choice survives page
   * changes. Intentionally not persisted to storage — a full reload restores
   * the expanded default.
   */
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  return (
    <ProtectedRoute allowedRoles={["STUDENT"]}>
      <StudentThemeSync />
      <LmsAccessGate>
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col font-sans antialiased text-slate-800 dark:text-slate-100 transition-colors">
          {/* Top Header - Exact design & layout matching AdminHeader */}
          <StudentHeader
            onToggleMobileMenu={() => setMobileMenuOpen((prev) => !prev)}
            isMobileMenuOpen={mobileMenuOpen}
          />

          {/* App Body - Left-Docked Sidebar + Fluid Main Content */}
          <div className="flex flex-1 w-full min-h-[calc(100vh-4rem)]">
            <StudentSidebar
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
      </LmsAccessGate>
    </ProtectedRoute>
  );
}
