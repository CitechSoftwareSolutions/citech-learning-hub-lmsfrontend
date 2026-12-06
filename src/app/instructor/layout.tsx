"use client";

import React, { useEffect, useState } from "react";
import { applyDomAccent } from "@/lib/theme-utils";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Layers, LayoutDashboard, LogOut, Menu, UserCircle, Video, Wallet, X } from "lucide-react";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { useAuth } from "@/context/AuthContext";
import { SignOutConfirmationModal } from "@/components/ui/SignOutConfirmationModal";

import { withBasePath } from "@/lib/basePath";
const NAV = [
  { href: "/instructor/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/instructor/batches", label: "My Batches", icon: Layers },
  { href: "/instructor/live", label: "Live Classes", icon: Video },
  { href: "/instructor/earnings", label: "My Earnings", icon: Wallet },
  { href: "/instructor/profile", label: "My Profile", icon: UserCircle },
];

/** Lecturer portal: their batches, students, schedule and live classes */
export default function InstructorLayout({ children }: { children: React.ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);
  // The lecturer portal uses the standard blue, whatever colour the admin area was set to in this browser
  useEffect(() => {
    applyDomAccent("blue");
    document.documentElement.classList.remove("dark");
  }, []);
  return (
    <ProtectedRoute allowedRoles={["INSTRUCTOR"]}>
      <div className="flex min-h-screen flex-col bg-slate-50 font-sans text-slate-800 antialiased dark:bg-slate-950 dark:text-slate-100">
        <InstructorHeader menuOpen={menuOpen} onToggleMenu={() => setMenuOpen((v) => !v)} />
        <div className="flex flex-1">
          <InstructorSidebar open={menuOpen} onNavigate={() => setMenuOpen(false)} />
          <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
            <div className="mx-auto w-full max-w-[1400px]">{children}</div>
          </main>
        </div>
      </div>
    </ProtectedRoute>
  );
}

function InstructorSidebar({ open, onNavigate }: { open: boolean; onNavigate: () => void }) {
  const pathname = usePathname();
  const links = (
    <nav className="flex flex-col gap-1 p-3">
      <p className="px-3 pb-1 pt-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">Teaching</p>
      {NAV.map((item) => {
        const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
              active
                ? "bg-brand-50 text-brand-700 dark:bg-brand-950 dark:text-brand-300"
                : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            }`}
          >
            <Icon className="h-4 w-4" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
  return (
    <>
      <aside className="sticky top-16 hidden h-[calc(100vh-4rem)] w-60 shrink-0 border-r border-slate-200 bg-white lg:block dark:border-slate-800 dark:bg-slate-900">
        {links}
      </aside>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button type="button" aria-label="Close menu" className="absolute inset-0 bg-slate-900/40" onClick={onNavigate} />
          <aside className="absolute left-0 top-16 h-[calc(100vh-4rem)] w-64 border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            {links}
          </aside>
        </div>
      )}
    </>
  );
}

function InstructorHeader({ menuOpen, onToggleMenu }: { menuOpen: boolean; onToggleMenu: () => void }) {
  const { user, logout } = useAuth();
  const [confirm, setConfirm] = useState(false);
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-slate-200 bg-white/90 px-4 backdrop-blur sm:px-6 dark:border-slate-800 dark:bg-slate-900/90">
      <button
        type="button"
        onClick={onToggleMenu}
        aria-label={menuOpen ? "Close menu" : "Open menu"}
        className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden dark:text-slate-300 dark:hover:bg-slate-800"
      >
        {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </button>
      <Link href="/instructor/dashboard" className="flex items-center gap-2.5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={withBasePath("/logo.png")} alt="" className="h-9 w-9 object-contain" />
        <span className="leading-tight">
          <span className="block text-sm font-bold text-slate-900 dark:text-white">CITECH LMS</span>
          <span className="block text-[11px] font-semibold uppercase tracking-wider text-brand-600">Lecturer Portal</span>
        </span>
      </Link>
      <div className="ml-auto flex items-center gap-3">
        <span className="hidden text-sm text-slate-600 sm:inline dark:text-slate-300">{user?.fullName}</span>
        <button
          type="button"
          onClick={() => setConfirm(true)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <LogOut className="h-4 w-4" /> Sign out
        </button>
      </div>
      <SignOutConfirmationModal isOpen={confirm} onClose={() => setConfirm(false)} onConfirm={logout} />
    </header>
  );
}
