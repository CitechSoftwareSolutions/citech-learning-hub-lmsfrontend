"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { LearningLoader } from "@/components/common/LearningLoader";

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: ("ADMIN" | "STUDENT")[];
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  allowedRoles = ["ADMIN", "STUDENT"],
}) => {
  const router = useRouter();
  const { user, isAuthenticated, isLoading, role } = useAuth();

  useEffect(() => {
    if (!isLoading) {
      if (!isAuthenticated || !user) {
        // Remember the page (e.g. a "Pay now" link from an email) so login can return to it
        const next = `${window.location.pathname}${window.location.search}`;
        router.push(next.startsWith("/student/") || next.startsWith("/admin/") ? `/login?next=${encodeURIComponent(next)}` : "/login");
        return;
      }

      // Check role authorization
      if (allowedRoles.length > 0 && role && !allowedRoles.includes(role)) {
        // Cross-role redirect
        if (role === "STUDENT") {
          router.push("/student/dashboard");
        } else if (role === "ADMIN") {
          router.push("/admin/dashboard");
        }
      }
    }
  }, [isAuthenticated, isLoading, user, role, allowedRoles, router]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-6 transition-colors">
        <LearningLoader
          size={64}
          speed={2.2}
          text="Verifying your session..."
        />
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return null;
  }

  if (allowedRoles.length > 0 && role && !allowedRoles.includes(role)) {
    return null;
  }

  return <>{children}</>;
};
