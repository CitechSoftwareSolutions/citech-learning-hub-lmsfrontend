import React from "react";
import { BellRing, Package, Presentation, Radio, UserRoundX, Wallet } from "lucide-react";
import {
  LayoutDashboardIcon,
  LayersIcon,
  BookOpenIcon,
  FileTextIcon,
  UsersIcon,
  GraduationCapIcon,
  VideoIcon,
  CreditCardIcon,
  ShieldCheckIcon,
  SettingsIcon,
  MessageSquareIcon,
  BellIcon,
} from "../components/ui/Icons";

export interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  section: string;
  badge?: string;
  isImplemented: boolean;
}

export interface NavSection {
  title: string;
  items: NavItem[];
}

export const ADMIN_NAV_SECTIONS: NavSection[] = [
  {
    title: "Overview",
    items: [
      {
        label: "Dashboard",
        href: "/admin/dashboard",
        icon: LayoutDashboardIcon,
        section: "Overview",
        isImplemented: true,
      },
    ],
  },
  {
    title: "Academic Management",
    items: [
      {
        label: "Live Classroom",
        href: "/admin/live",
        icon: Radio,
        section: "Academic Management",
        isImplemented: true,
      },
      {
        label: "Batches",
        href: "/admin/batches",
        icon: LayersIcon,
        section: "Academic Management",
        isImplemented: true,
      },
      {
        label: "Courses",
        href: "/admin/courses",
        icon: BookOpenIcon,
        section: "Academic Management",
        isImplemented: true,
      },
      {
        label: "Bundle Offers",
        href: "/admin/bundles",
        icon: Package,
        section: "Academic Management",
        isImplemented: true,
      },
      {
        label: "Students",
        href: "/admin/students",
        icon: UsersIcon,
        section: "Academic Management",
        isImplemented: true,
      },
      {
        label: "Question Bank",
        href: "/admin/question-bank",
        icon: GraduationCapIcon,
        section: "Academic Management",
        isImplemented: true,
      },
      {
        label: "Workshops",
        href: "/admin/workshops",
        icon: UsersIcon,
        section: "Academic Management",
        isImplemented: true,
      },
      {
        label: "Recordings",
        href: "/admin/recordings",
        icon: VideoIcon,
        section: "Academic Management",
        isImplemented: true,
      },
      {
        label: "Materials",
        href: "/admin/materials",
        icon: FileTextIcon,
        section: "Academic Management",
        isImplemented: true,
      },
      {
        label: "Feedback",
        href: "/admin/feedback",
        icon: MessageSquareIcon,
        section: "Academic Management",
        isImplemented: true,
      },
      {
        label: "Announcements",
        href: "/admin/announcements",
        icon: BellIcon,
        section: "Academic Management",
        isImplemented: true,
      },
    ],
  },
  {
    title: "Lecturers",
    items: [
      {
        label: "Lecturers",
        href: "/admin/lecturers",
        icon: Presentation,
        section: "Lecturers",
        isImplemented: true,
      },
      {
        label: "Lecturer Earnings",
        href: "/admin/lecturer-earnings",
        icon: Wallet,
        section: "Lecturers",
        isImplemented: true,
      },
    ],
  },
  {
    title: "Finance",
    items: [
      {
        label: "Payments",
        href: "/admin/payments",
        icon: CreditCardIcon,
        section: "Finance",
        isImplemented: true,
      },
      {
        label: "Bank Slips",
        href: "/admin/payment-slips",
        icon: ShieldCheckIcon,
        section: "Finance",
        isImplemented: true,
      },
      {
        label: "Unpaid Registrations",
        href: "/admin/unpaid-registrations",
        icon: UserRoundX,
        section: "Finance",
        isImplemented: true,
      },
      {
        label: "Dues & Reminders",
        href: "/admin/dues",
        icon: BellRing,
        section: "Finance",
        isImplemented: true,
      },
    ],
  },
  {
    title: "System",
    items: [
      {
        label: "Settings",
        href: "/admin/settings",
        icon: SettingsIcon,
        section: "System",
        isImplemented: true,
      },
    ],
  },
];

/** Flat list of all admin navigation items */
export const ADMIN_NAV_ITEMS: NavItem[] =
  ADMIN_NAV_SECTIONS.flatMap((sec) => sec.items);

