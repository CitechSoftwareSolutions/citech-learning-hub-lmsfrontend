"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  User,
  Shield,
  Palette,
  Bell,
  Sliders,
  Camera,
  Trash2,
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Save,
  Laptop,
  Globe,
  Landmark,
  Mail,
  Phone,
  Calendar,
  Building,
  Check,
  RefreshCw,
  Sun,
  Moon,
  Monitor,
  ChevronDown,
  Search,
  Clock,
  GraduationCap,
  UploadCloud,
  Image as ImageIcon,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { LearningLoader } from "@/components/common/LearningLoader";
import {
  fetchAdminProfile,
  updateAdminProfile,
  uploadAdminAvatar,
  removeAdminAvatar,
  changeAdminPassword,
  changeAdminEmail,
  fetchSessionInfo,
  fetchAdminPreferences,
  saveAdminPreferences,
  fetchSystemSettings,
  saveSystemSettings,
  uploadLmsLogo,
  AdminProfileData,
  UserPreferences,
  SystemSettings,
  SessionInfo,
} from "@/lib/admin-settings-api";
import { setStoredDateFormat, setStoredTimezone, formatDate } from "@/lib/date-utils";
import { applyAdminTheme, applyAdminAccent } from "@/lib/theme-utils";
import { UISelect } from "@/components/common/UISelect";

type SettingsTab =
  | "profile"
  | "security"
  | "appearance"
  | "notifications"
  | "branding"
  | "lms" | "bank";

const ACCENT_COLORS = [
  { id: "blue", name: "CITECH Blue", hex: "#1d4ed8", bgClass: "bg-brand-600" },
  { id: "teal", name: "Pacific Teal", hex: "#0284c7", bgClass: "bg-sky-600" },
  { id: "sapphire", name: "Royal Sapphire", hex: "#0284c7", bgClass: "bg-sky-600" },
  { id: "violet", name: "Vivid Violet", hex: "#7c3aed", bgClass: "bg-violet-600" },
  { id: "amber", name: "Warm Amber", hex: "#d97706", bgClass: "bg-amber-600" },
  { id: "black", name: "Midnight Black", hex: "#0f172a", bgClass: "bg-slate-900" },
];

const GLOBAL_TIMEZONES = [
  // UTC / GMT
  { value: "UTC (GMT+00:00)", label: "UTC / GMT (Coordinated Universal Time)", offset: "GMT+00:00", region: "UTC" },
  { value: "Europe/London (GMT+00:00)", label: "Europe/London (United Kingdom, GMT/BST)", offset: "GMT+00:00", region: "Europe" },
  { value: "Europe/Dublin (GMT+00:00)", label: "Europe/Dublin (Ireland, IST)", offset: "GMT+00:00", region: "Europe" },
  { value: "Europe/Lisbon (GMT+00:00)", label: "Europe/Lisbon (Portugal, WET)", offset: "GMT+00:00", region: "Europe" },

  // Europe
  { value: "Europe/Paris (GMT+01:00)", label: "Europe/Paris (France, CET)", offset: "GMT+01:00", region: "Europe" },
  { value: "Europe/Berlin (GMT+01:00)", label: "Europe/Berlin (Germany, CET)", offset: "GMT+01:00", region: "Europe" },
  { value: "Europe/Rome (GMT+01:00)", label: "Europe/Rome (Italy, CET)", offset: "GMT+01:00", region: "Europe" },
  { value: "Europe/Madrid (GMT+01:00)", label: "Europe/Madrid (Spain, CET)", offset: "GMT+01:00", region: "Europe" },
  { value: "Europe/Amsterdam (GMT+01:00)", label: "Europe/Amsterdam (Netherlands)", offset: "GMT+01:00", region: "Europe" },
  { value: "Europe/Brussels (GMT+01:00)", label: "Europe/Brussels (Belgium)", offset: "GMT+01:00", region: "Europe" },
  { value: "Europe/Zurich (GMT+01:00)", label: "Europe/Zurich (Switzerland)", offset: "GMT+01:00", region: "Europe" },
  { value: "Europe/Vienna (GMT+01:00)", label: "Europe/Vienna (Austria)", offset: "GMT+01:00", region: "Europe" },
  { value: "Europe/Athens (GMT+02:00)", label: "Europe/Athens (Greece, EET)", offset: "GMT+02:00", region: "Europe" },
  { value: "Europe/Helsinki (GMT+02:00)", label: "Europe/Helsinki (Finland, EET)", offset: "GMT+02:00", region: "Europe" },
  { value: "Europe/Bucharest (GMT+02:00)", label: "Europe/Bucharest (Romania)", offset: "GMT+02:00", region: "Europe" },
  { value: "Europe/Moscow (GMT+03:00)", label: "Europe/Moscow (Russia, MSK)", offset: "GMT+03:00", region: "Europe" },
  { value: "Europe/Istanbul (GMT+03:00)", label: "Europe/Istanbul (Turkey, TRT)", offset: "GMT+03:00", region: "Europe" },

  // South Asia
  { value: "Asia/Colombo (GMT+05:30)", label: "Asia/Colombo (Sri Lanka Standard Time, SLST)", offset: "GMT+05:30", region: "Asia" },
  { value: "Asia/Kolkata (GMT+05:30)", label: "Asia/Kolkata (India Standard Time, IST)", offset: "GMT+05:30", region: "Asia" },
  { value: "Asia/Karachi (GMT+05:00)", label: "Asia/Karachi (Pakistan Standard Time, PKT)", offset: "GMT+05:00", region: "Asia" },
  { value: "Asia/Dhaka (GMT+06:00)", label: "Asia/Dhaka (Bangladesh Standard Time, BST)", offset: "GMT+06:00", region: "Asia" },
  { value: "Asia/Kathmandu (GMT+05:45)", label: "Asia/Kathmandu (Nepal Time, NPT)", offset: "GMT+05:45", region: "Asia" },
  { value: "Asia/Thimphu (GMT+06:00)", label: "Asia/Thimphu (Bhutan Time)", offset: "GMT+06:00", region: "Asia" },
  { value: "Indian/Maldives (GMT+05:00)", label: "Indian/Maldives (Maldives Time, MVT)", offset: "GMT+05:00", region: "Asia" },

  // Middle East
  { value: "Asia/Dubai (GMT+04:00)", label: "Asia/Dubai (United Arab Emirates, GST)", offset: "GMT+04:00", region: "Middle East" },
  { value: "Asia/Riyadh (GMT+03:00)", label: "Asia/Riyadh (Saudi Arabia, AST)", offset: "GMT+03:00", region: "Middle East" },
  { value: "Asia/Qatar (GMT+03:00)", label: "Asia/Qatar (Qatar, AST)", offset: "GMT+03:00", region: "Middle East" },
  { value: "Asia/Kuwait (GMT+03:00)", label: "Asia/Kuwait (Kuwait, AST)", offset: "GMT+03:00", region: "Middle East" },
  { value: "Asia/Muscat (GMT+04:00)", label: "Asia/Muscat (Oman, GST)", offset: "GMT+04:00", region: "Middle East" },
  { value: "Asia/Bahrain (GMT+03:00)", label: "Asia/Bahrain (Bahrain, AST)", offset: "GMT+03:00", region: "Middle East" },
  { value: "Asia/Tehran (GMT+03:30)", label: "Asia/Tehran (Iran, IRST)", offset: "GMT+03:30", region: "Middle East" },
  { value: "Asia/Jerusalem (GMT+02:00)", label: "Asia/Jerusalem (Israel, IST)", offset: "GMT+02:00", region: "Middle East" },
  { value: "Asia/Beirut (GMT+02:00)", label: "Asia/Beirut (Lebanon, EET)", offset: "GMT+02:00", region: "Middle East" },
  { value: "Asia/Amman (GMT+03:00)", label: "Asia/Amman (Jordan, EEST)", offset: "GMT+03:00", region: "Middle East" },

  // East & Southeast Asia
  { value: "Asia/Singapore (GMT+08:00)", label: "Asia/Singapore (Singapore Time, SGT)", offset: "GMT+08:00", region: "Asia" },
  { value: "Asia/Kuala_Lumpur (GMT+08:00)", label: "Asia/Kuala_Lumpur (Malaysia Time, MYT)", offset: "GMT+08:00", region: "Asia" },
  { value: "Asia/Hong_Kong (GMT+08:00)", label: "Asia/Hong_Kong (Hong Kong, HKT)", offset: "GMT+08:00", region: "Asia" },
  { value: "Asia/Tokyo (GMT+09:00)", label: "Asia/Tokyo (Japan Standard Time, JST)", offset: "GMT+09:00", region: "Asia" },
  { value: "Asia/Seoul (GMT+09:00)", label: "Asia/Seoul (Korea Standard Time, KST)", offset: "GMT+09:00", region: "Asia" },
  { value: "Asia/Shanghai (GMT+08:00)", label: "Asia/Shanghai (China Standard Time, CST)", offset: "GMT+08:00", region: "Asia" },
  { value: "Asia/Taipei (GMT+08:00)", label: "Asia/Taipei (Taiwan, CST)", offset: "GMT+08:00", region: "Asia" },
  { value: "Asia/Bangkok (GMT+07:00)", label: "Asia/Bangkok (Thailand, ICT)", offset: "GMT+07:00", region: "Asia" },
  { value: "Asia/Jakarta (GMT+07:00)", label: "Asia/Jakarta (Western Indonesia, WIB)", offset: "GMT+07:00", region: "Asia" },
  { value: "Asia/Manila (GMT+08:00)", label: "Asia/Manila (Philippines, PHT)", offset: "GMT+08:00", region: "Asia" },
  { value: "Asia/Ho_Chi_Minh (GMT+07:00)", label: "Asia/Ho_Chi_Minh (Vietnam, ICT)", offset: "GMT+07:00", region: "Asia" },

  // Australia & Pacific
  { value: "Australia/Sydney (GMT+10:00)", label: "Australia/Sydney (Eastern Time, AEST/AEDT)", offset: "GMT+10:00", region: "Pacific" },
  { value: "Australia/Melbourne (GMT+10:00)", label: "Australia/Melbourne (Victoria, AEST/AEDT)", offset: "GMT+10:00", region: "Pacific" },
  { value: "Australia/Brisbane (GMT+10:00)", label: "Australia/Brisbane (Queensland, AEST)", offset: "GMT+10:00", region: "Pacific" },
  { value: "Australia/Adelaide (GMT+09:30)", label: "Australia/Adelaide (South Australia, ACST)", offset: "GMT+09:30", region: "Pacific" },
  { value: "Australia/Perth (GMT+08:00)", label: "Australia/Perth (Western Australia, AWST)", offset: "GMT+08:00", region: "Pacific" },
  { value: "Pacific/Auckland (GMT+12:00)", label: "Pacific/Auckland (New Zealand, NZST/NZDT)", offset: "GMT+12:00", region: "Pacific" },
  { value: "Pacific/Fiji (GMT+12:00)", label: "Pacific/Fiji (Fiji Time, FJT)", offset: "GMT+12:00", region: "Pacific" },
  { value: "Pacific/Honolulu (GMT-10:00)", label: "Pacific/Honolulu (Hawaii Time, HST)", offset: "GMT-10:00", region: "Pacific" },

  // Americas
  { value: "America/New_York (GMT-05:00)", label: "America/New_York (US Eastern Time, EST/EDT)", offset: "GMT-05:00", region: "Americas" },
  { value: "America/Chicago (GMT-06:00)", label: "America/Chicago (US Central Time, CST/CDT)", offset: "GMT-06:00", region: "Americas" },
  { value: "America/Denver (GMT-07:00)", label: "America/Denver (US Mountain Time, MST/MDT)", offset: "GMT-07:00", region: "Americas" },
  { value: "America/Los_Angeles (GMT-08:00)", label: "America/Los_Angeles (US Pacific Time, PST/PDT)", offset: "GMT-08:00", region: "Americas" },
  { value: "America/Anchorage (GMT-09:00)", label: "America/Anchorage (Alaska Time, AKST)", offset: "GMT-09:00", region: "Americas" },
  { value: "America/Toronto (GMT-05:00)", label: "America/Toronto (Canada Eastern, EST)", offset: "GMT-05:00", region: "Americas" },
  { value: "America/Vancouver (GMT-08:00)", label: "America/Vancouver (Canada Pacific, PST)", offset: "GMT-08:00", region: "Americas" },
  { value: "America/Sao_Paulo (GMT-03:00)", label: "America/Sao_Paulo (Brazil, BRT)", offset: "GMT-03:00", region: "Americas" },
  { value: "America/Buenos_Aires (GMT-03:00)", label: "America/Buenos_Aires (Argentina, ART)", offset: "GMT-03:00", region: "Americas" },
  { value: "America/Mexico_City (GMT-06:00)", label: "America/Mexico_City (Mexico, CST)", offset: "GMT-06:00", region: "Americas" },
  { value: "America/Bogota (GMT-05:00)", label: "America/Bogota (Colombia, COT)", offset: "GMT-05:00", region: "Americas" },
  { value: "America/Lima (GMT-05:00)", label: "America/Lima (Peru, PET)", offset: "GMT-05:00", region: "Americas" },

  // Africa
  { value: "Africa/Cairo (GMT+02:00)", label: "Africa/Cairo (Egypt, EET)", offset: "GMT+02:00", region: "Africa" },
  { value: "Africa/Johannesburg (GMT+02:00)", label: "Africa/Johannesburg (South Africa, SAST)", offset: "GMT+02:00", region: "Africa" },
  { value: "Africa/Nairobi (GMT+03:00)", label: "Africa/Nairobi (Kenya / East Africa, EAT)", offset: "GMT+03:00", region: "Africa" },
  { value: "Africa/Lagos (GMT+01:00)", label: "Africa/Lagos (Nigeria / West Africa, WAT)", offset: "GMT+01:00", region: "Africa" },
  { value: "Africa/Accra (GMT+00:00)", label: "Africa/Accra (Ghana, GMT)", offset: "GMT+00:00", region: "Africa" },
  { value: "Africa/Casablanca (GMT+01:00)", label: "Africa/Casablanca (Morocco, WET)", offset: "GMT+01:00", region: "Africa" },
];

const DATE_FORMATS = [
  { value: "DD/MM/YYYY", label: "DD/MM/YYYY", example: "10/09/2026", desc: "UK & International Standard" },
  { value: "MM/DD/YYYY", label: "MM/DD/YYYY", example: "09/10/2026", desc: "US Standard Format" },
  { value: "YYYY-MM-DD", label: "YYYY-MM-DD", example: "2026-09-10", desc: "ISO 8601 International" },
  { value: "D MMMM YYYY", label: "D MMMM YYYY", example: "10 September 2026", desc: "Long Expanded Date" },
  { value: "MMM D, YYYY", label: "MMM D, YYYY", example: "Sep 10, 2026", desc: "Medium Abbreviated Date" },
  { value: "DD.MM.YYYY", label: "DD.MM.YYYY", example: "10.09.2026", desc: "European Dot Notation" },
  { value: "YYYY/MM/DD", label: "YYYY/MM/DD", example: "2026/09/10", desc: "East Asian Format" },
];

export default function AdminSettingsPage() {
  const { user: authUser, updateUser } = useAuth();
  const [activeTab, setActiveTab] = useState<SettingsTab>("profile");
  const [initialLoading, setInitialLoading] = useState(true);

  // Profile state
  const [profile, setProfile] = useState<AdminProfileData | null>(null);
  const [fullName, setFullName] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Security state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  // Email Change Modal State
  const [emailModalOpen, setEmailModalOpen] = useState(false);
  const [newEmail, setNewEmail] = useState("");
  const [emailPwConfirm, setEmailPwConfirm] = useState("");
  const [savingEmail, setSavingEmail] = useState(false);

  // Sessions state
  const [sessionInfo, setSessionInfo] = useState<SessionInfo | null>(null);

  // Preferences (Appearance & Notifications)
  const [preferences, setPreferences] = useState<UserPreferences>({
    appearance: {
      theme: "light",
      accentColor: "blue",
      sidebarPreference: "expanded",
      interfaceDensity: "comfortable",
    },
    notifications: {
      studentRegistration: true,
      newEnrollment: true,
      paymentReceived: true,
      paymentOverdue: true,
      upcomingInstallment: true,
      assignmentSubmission: true,
      examSubmission: true,
      systemAnnouncements: true,
      securityAlerts: true,
    },
  });
  const [savingPreferences, setSavingPreferences] = useState(false);

  // System Settings (LMS, Branding, Payment)
  const [systemSettings, setSystemSettings] = useState<SystemSettings>({
    general: {
      lmsName: "CITECH LMS",
      organizationName: "CITECH Learning Hub",
      contactEmail: "info@citechlearninghub.com",
      contactPhone: "+94 11 234 5678",
      timezone: "Asia/Colombo (GMT+05:30)",
      dateFormat: "DD/MM/YYYY",
      defaultLanguage: "English (UK)",
    },
    branding: {
      logoUrl: null,
      faviconUrl: null,
      portalTitle: "MedLMS Admin Control Suite",
      loginTagline: "Sign in to view your records and study modules",
      primaryAccent: "#1d4ed8",
      footerText: "© 2026 CITECH LMS. All rights reserved.",
    },
    payment: {
      currencyCode: "LKR",
      currencySymbol: "Rs.",
      installmentReminderDays: 3,
      overdueGraceDays: 7,
      enableOverdueAlerts: true,
      enableReceiptGeneration: true,
      receiptHeader: "CITECH Learning Hub - Official Fee Receipt",
      receiptNotes: "Thank you for your payment. Please retain this receipt for your records.",
      bankName: "",
      bankBranch: "",
      bankAccountName: "",
      bankAccountNumber: "",
      bankInstructions: "",
    },
  });
  const [savingSystem, setSavingSystem] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const logoInputRef = useRef<HTMLInputElement>(null);

  // Timezone & Date Dropdown State
  const [timezoneDropdownOpen, setTimezoneDropdownOpen] = useState(false);
  const [timezoneSearch, setTimezoneSearch] = useState("");
  const [timezoneRegionFilter, setTimezoneRegionFilter] = useState("All");
  const [dateDropdownOpen, setDateDropdownOpen] = useState(false);
  const timezoneRef = useRef<HTMLDivElement>(null);
  const dateRef = useRef<HTMLDivElement>(null);

  // Close dropdowns on click outside
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (timezoneRef.current && !timezoneRef.current.contains(e.target as Node)) {
        setTimezoneDropdownOpen(false);
      }
      if (dateRef.current && !dateRef.current.contains(e.target as Node)) {
        setDateDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Notifications / Toast
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const showToast = (message: string, type: "success" | "error" = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4500);
  };

  // Load all initial data on mount
  useEffect(() => {
    async function loadData() {
      try {
        setInitialLoading(true);
        const [profileData, prefsData, sysData, sessionData] = await Promise.allSettled([
          fetchAdminProfile(),
          fetchAdminPreferences(),
          fetchSystemSettings(),
          fetchSessionInfo(),
        ]);

        if (profileData.status === "fulfilled") {
          setProfile(profileData.value);
          setFullName(profileData.value.fullName || "");
        }
        if (prefsData.status === "fulfilled") {
          let savedAccent: "blue" | "teal" | "sapphire" | "violet" | "amber" | "black" = "blue";
          let savedTheme: "light" | "dark" | "system" = "light";
          if (typeof window !== "undefined") {
            const localAcc = localStorage.getItem("citech_admin_accent_color") as typeof savedAccent | null;
            const localTh = localStorage.getItem("citech_admin_theme_mode") as typeof savedTheme | null;
            if (localAcc) {
              savedAccent = localAcc;
            } else if (prefsData.value.appearance?.accentColor) {
              savedAccent = prefsData.value.appearance.accentColor;
            }

            if (localTh) {
              savedTheme = localTh;
            } else if (prefsData.value.appearance?.theme) {
              savedTheme = prefsData.value.appearance.theme;
            }
          } else {
            savedAccent = prefsData.value.appearance?.accentColor || "blue";
            savedTheme = prefsData.value.appearance?.theme || "light";
          }

          setPreferences({
            ...prefsData.value,
            appearance: {
              ...prefsData.value.appearance,
              accentColor: savedAccent,
              theme: savedTheme,
            },
          });
        }
        if (sysData.status === "fulfilled") {
          setSystemSettings(sysData.value);
          if (sysData.value.general?.dateFormat) {
            setStoredDateFormat(sysData.value.general.dateFormat);
          }
          if (sysData.value.general?.timezone) {
            setStoredTimezone(sysData.value.general.timezone);
          }
          if (sysData.value.branding?.logoUrl) {
            try {
              localStorage.setItem("citech_lms_logo", sysData.value.branding.logoUrl);
              window.dispatchEvent(new Event("citech_logo_updated"));
            } catch (e) {}
          }
        }
        if (sessionData.status === "fulfilled") {
          setSessionInfo(sessionData.value);
        }
      } catch (err: any) {
        showToast(err.message || "Error loading settings", "error");
      } finally {
        setInitialLoading(false);
      }
    }
    loadData();
  }, []);

  // Theme application helper
  const applyThemeMode = (theme: "light" | "dark" | "system") => {
    applyAdminTheme(theme);
  };

  // Accent color application helper
  const applyAccentColor = (accent: string) => {
    applyAdminAccent(accent);
  };

  // Profile Save
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});
    if (!fullName.trim()) {
      setFieldErrors({ fullName: "Full name is required" });
      return;
    }

    try {
      setSavingProfile(true);
      const updated = await updateAdminProfile({ fullName: fullName.trim() });
      setProfile(updated);
      updateUser({ fullName: updated.fullName });
      showToast("Profile information updated successfully!");
    } catch (err: any) {
      if (err.errors) setFieldErrors(err.errors);
      showToast(err.message || "Failed to update profile", "error");
    } finally {
      setSavingProfile(false);
    }
  };

  // Avatar Upload
  const handleAvatarSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      showToast("Selected image exceeds maximum allowed limit of 5MB", "error");
      return;
    }

    try {
      setUploadingAvatar(true);
      const res = await uploadAdminAvatar(file);
      setProfile(res.user);
      updateUser({ profileImage: res.profileImage });
      showToast("Profile photo uploaded and saved successfully!");
    } catch (err: any) {
      showToast(err.message || "Failed to upload photo", "error");
    } finally {
      setUploadingAvatar(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  // Avatar Remove
  const handleAvatarRemove = async () => {
    try {
      setUploadingAvatar(true);
      const updated = await removeAdminAvatar();
      setProfile(updated);
      updateUser({ profileImage: null });
      showToast("Profile photo removed successfully");
    } catch (err: any) {
      showToast(err.message || "Failed to remove photo", "error");
    } finally {
      setUploadingAvatar(false);
    }
  };

  // Password Change
  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});

    if (!currentPassword) {
      setFieldErrors((prev) => ({ ...prev, currentPassword: "Current password is required" }));
      return;
    }
    if (newPassword.length < 8) {
      setFieldErrors((prev) => ({ ...prev, newPassword: "New password must be at least 8 characters" }));
      return;
    }
    if (newPassword !== confirmPassword) {
      setFieldErrors((prev) => ({ ...prev, confirmPassword: "Passwords do not match" }));
      return;
    }

    try {
      setSavingPassword(true);
      const msg = await changeAdminPassword({ currentPassword, newPassword, confirmPassword });
      showToast(msg || "Password updated successfully!");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err: any) {
      if (err.errors) setFieldErrors(err.errors);
      showToast(err.message || "Failed to change password", "error");
    } finally {
      setSavingPassword(false);
    }
  };

  // Password strength calculator
  const getPasswordStrength = (pw: string) => {
    if (!pw) return { score: 0, label: "Enter password", color: "bg-slate-200" };
    let score = 0;
    if (pw.length >= 8) score++;
    if (/[A-Z]/.test(pw)) score++;
    if (/[0-9]/.test(pw)) score++;
    if (/[^A-Za-z0-9]/.test(pw)) score++;

    if (score <= 1) return { score: 25, label: "Weak", color: "bg-rose-500" };
    if (score === 2) return { score: 50, label: "Fair", color: "bg-amber-500" };
    if (score === 3) return { score: 75, label: "Good", color: "bg-blue-500" };
    return { score: 100, label: "Strong", color: "bg-brand-500" };
  };
  const pwStrength = getPasswordStrength(newPassword);

  // Email Change
  const handleEmailChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});

    if (!newEmail.trim()) {
      setFieldErrors({ newEmail: "New email is required" });
      return;
    }
    if (!emailPwConfirm) {
      setFieldErrors({ emailPwConfirm: "Password confirmation is required" });
      return;
    }

    try {
      setSavingEmail(true);
      const res = await changeAdminEmail({ newEmail: newEmail.trim(), currentPassword: emailPwConfirm });
      setProfile(res.user);
      updateUser({ email: res.user.email });
      showToast("Email address updated successfully!");
      setEmailModalOpen(false);
      setNewEmail("");
      setEmailPwConfirm("");
    } catch (err: any) {
      if (err.errors) setFieldErrors(err.errors);
      showToast(err.message || "Failed to change email", "error");
    } finally {
      setSavingEmail(false);
    }
  };

  // Appearance & Notification Preferences Save
  const handleSavePreferences = async (updated: Partial<UserPreferences>) => {
    // Construct full merged preferences object
    const nextPrefs: UserPreferences = {
      ...preferences,
      ...updated,
      appearance: {
        ...preferences.appearance,
        ...(updated.appearance || {}),
      },
      notifications: {
        ...preferences.notifications,
        ...(updated.notifications || {}),
      },
    };

    // Optimistically apply to DOM & local state for instant UI reaction
    setPreferences(nextPrefs);

    if (updated.appearance?.theme) {
      applyThemeMode(updated.appearance.theme);
    }
    if (updated.appearance?.accentColor) {
      applyAccentColor(updated.appearance.accentColor);
    }

    try {
      setSavingPreferences(true);
      const res = await saveAdminPreferences(nextPrefs);
      setPreferences(res);
      showToast("Preferences saved successfully!");
    } catch (err: any) {
      showToast(err.message || "Failed to save preferences", "error");
    } finally {
      setSavingPreferences(false);
    }
  };

  // System Settings Save
  const handleSaveSystemSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSavingSystem(true);
      const res = await saveSystemSettings(systemSettings);
      setSystemSettings(res);
      if (res.general?.dateFormat) {
        setStoredDateFormat(res.general.dateFormat);
      }
      if (res.general?.timezone) {
        setStoredTimezone(res.general.timezone);
      }
      if (res.branding?.logoUrl) {
        try {
          localStorage.setItem("citech_lms_logo", res.branding.logoUrl);
          window.dispatchEvent(new Event("citech_logo_updated"));
        } catch (e) {}
      }
      showToast("LMS System configuration updated successfully!");
    } catch (err: any) {
      showToast(err.message || "Failed to save system settings", "error");
    } finally {
      setSavingSystem(false);
    }
  };

  // Logo Upload Handler
  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 15 * 1024 * 1024) {
      showToast("Logo file size must be less than 15MB", "error");
      return;
    }

    try {
      setUploadingLogo(true);
      const res = await uploadLmsLogo(file);
      setSystemSettings((prev) => ({
        ...prev,
        branding: {
          ...prev.branding,
          logoUrl: res.logoUrl,
        },
      }));
      try {
        localStorage.setItem("citech_lms_logo", res.logoUrl);
        window.dispatchEvent(new Event("citech_logo_updated"));
      } catch (e) {}
      showToast("Institution logo uploaded and synced across all student & admin accounts!");
    } catch (err: any) {
      showToast(err.message || "Failed to upload logo", "error");
    } finally {
      setUploadingLogo(false);
      if (logoInputRef.current) logoInputRef.current.value = "";
    }
  };

  // Logo Removal Handler
  const handleRemoveLogo = async () => {
    if (!confirm("Are you sure you want to remove the institutional logo? The default CITECH LMS icon will be restored across all student & admin accounts.")) return;
    try {
      setUploadingLogo(true);
      const updatedBranding = {
        ...systemSettings.branding,
        logoUrl: null,
      };
      const res = await saveSystemSettings({
        ...systemSettings,
        branding: updatedBranding,
      });
      setSystemSettings(res);
      try {
        localStorage.removeItem("citech_lms_logo");
        window.dispatchEvent(new Event("citech_logo_updated"));
      } catch (e) {}
      showToast("Institution logo removed. Default branding restored across all portals.");
    } catch (err: any) {
      showToast(err.message || "Failed to remove logo", "error");
    } finally {
      setUploadingLogo(false);
    }
  };

  // Branding & Platform Titles Save
  const handleSaveBranding = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSavingSystem(true);
      const res = await saveSystemSettings(systemSettings);
      setSystemSettings(res);
      if (res.branding?.logoUrl) {
        try {
          localStorage.setItem("citech_lms_logo", res.branding.logoUrl);
          window.dispatchEvent(new Event("citech_logo_updated"));
        } catch (e) {}
      } else {
        try {
          localStorage.removeItem("citech_lms_logo");
          window.dispatchEvent(new Event("citech_logo_updated"));
        } catch (e) {}
      }
      showToast("Institutional branding updated and broadcast to all student & admin sessions!");
    } catch (err: any) {
      showToast(err.message || "Failed to save branding", "error");
    } finally {
      setSavingSystem(false);
    }
  };

  const getInitials = (name?: string) => {
    if (!name) return "AD";
    const parts = name.trim().split(" ");
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return name.slice(0, 2).toUpperCase();
  };

  const NAV_ITEMS = [
    { id: "profile" as SettingsTab, label: "Profile", icon: User, desc: "Personal info & avatar" },
    { id: "security" as SettingsTab, label: "Security", icon: Shield, desc: "Password & active sessions" },
    { id: "appearance" as SettingsTab, label: "Appearance", icon: Palette, desc: "Theme & visual palette" },
    { id: "notifications" as SettingsTab, label: "Notifications", icon: Bell, desc: "Alerts & event triggers" },
    { id: "branding" as SettingsTab, label: "Branding & Logo", icon: GraduationCap, desc: "Platform logo & headers" },
    { id: "lms" as SettingsTab, label: "Date & Time", icon: Globe, desc: "Timezone & date format" },
    { id: "bank" as SettingsTab, label: "Bank Transfer", icon: Landmark, desc: "Account for student payments" },
  ];

  if (initialLoading) {
    return (
      <div className="flex-1 w-full min-h-[420px] flex items-center justify-center p-8">
        <LearningLoader
          size={60}
          speed={2.2}
          text="Loading Admin Settings..."
          variant="card"
        />
      </div>
    );
  }

  return (
    <div className="w-full font-sans text-slate-900 dark:text-slate-100 space-y-6">
      {/* Toast Notification Banner */}
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 px-5 py-3.5 rounded-2xl shadow-xl border text-sm font-semibold animate-in fade-in slide-in-from-bottom-4 duration-300 ${
            toast.type === "success"
              ? "bg-brand-950 text-brand-100 border-brand-800 shadow-brand-900/20"
              : "bg-rose-950 text-rose-100 border-rose-800 shadow-rose-900/20"
          }`}
        >
          {toast.type === "success" ? (
            <CheckCircle2 className="w-5 h-5 text-brand-400 shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Page Header */}
      <div className="mb-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5 mb-1.5">
              <div className="p-2.5 bg-brand-600 text-white rounded-2xl shadow-md shadow-brand-600/20">
                <Sliders className="w-5 h-5" />
              </div>
              <h1 className="text-2xl md:text-3xl font-black tracking-tight text-slate-900 dark:text-white">
                Admin Settings & Configuration
              </h1>
            </div>
            <p className="text-xs md:text-sm text-slate-500 dark:text-slate-400">
              Manage your administrator credentials, portal preferences, notifications, and system rules.
            </p>
          </div>
        </div>
      </div>

      {/* Mobile Horizontal Navigation Tabs */}
      <div className="lg:hidden mb-6 overflow-x-auto pb-2 scrollbar-none flex gap-2">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                isActive
                  ? "bg-brand-600 text-white shadow-md shadow-brand-600/20"
                  : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800"
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Two-Column Desktop Settings Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Settings Navigation Sidebar */}
        <div className="hidden lg:block lg:col-span-4 sticky top-6">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs space-y-1.5">
            <div className="px-3 py-2.5 mb-1">
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                System Control Center
              </p>
            </div>
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center justify-between p-3.5 rounded-2xl text-left transition-all cursor-pointer group ${
                    isActive
                      ? "bg-brand-50 dark:bg-brand-950/60 border border-brand-200 dark:border-brand-800/80 text-brand-900 dark:text-brand-300 shadow-xs"
                      : "text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div
                      className={`p-2.5 rounded-xl transition-colors ${
                        isActive
                          ? "bg-brand-600 text-white shadow-xs"
                          : "bg-slate-100 dark:bg-slate-800 text-slate-500 group-hover:text-slate-900 dark:group-hover:text-white"
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs font-bold leading-tight truncate">{item.label}</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">{item.desc}</p>
                    </div>
                  </div>
                  {isActive && <div className="w-2 h-2 rounded-full bg-brand-600 dark:bg-brand-400 shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Column: Settings Content Panels */}
        <div className="lg:col-span-8 space-y-6">
          {/* ========================================== */}
          {/* TAB 1: PROFILE SETTINGS */}
          {/* ========================================== */}
          {activeTab === "profile" && (
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 md:p-8 shadow-xs space-y-8 animate-in fade-in duration-200">
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">Admin Profile</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Manage your personal administrator identity, contact information, and avatar photo.
                </p>
              </div>

              {/* Profile Photo Section */}
              <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700/80 flex flex-col sm:flex-row items-center gap-6">
                <div className="relative group shrink-0">
                  <div className="w-24 h-24 rounded-3xl overflow-hidden bg-brand-600 text-white flex items-center justify-center font-black text-2xl shadow-md border-2 border-white dark:border-slate-800">
                    {uploadingAvatar ? (
                      <Loader2 className="w-8 h-8 animate-spin text-white" />
                    ) : profile?.profileImage ? (
                      <img
                        src={profile.profileImage}
                        alt={profile.fullName}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span>{getInitials(profile?.fullName)}</span>
                    )}
                  </div>
                </div>

                <div className="flex-1 text-center sm:text-left space-y-2">
                  <p className="text-xs font-bold text-slate-900 dark:text-white">Profile Photo</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                    Upload a high-resolution portrait. JPG, PNG, WEBP, or GIF up to 5MB.
                  </p>

                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={handleAvatarSelect}
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploadingAvatar}
                      className="px-3.5 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold transition-all shadow-xs flex items-center gap-2 cursor-pointer disabled:opacity-60"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      <span>{profile?.profileImage ? "Change Photo" : "Upload Photo"}</span>
                    </button>

                    {profile?.profileImage && (
                      <button
                        type="button"
                        onClick={handleAvatarRemove}
                        disabled={uploadingAvatar}
                        className="px-3.5 py-2 rounded-xl bg-slate-200 dark:bg-slate-700 hover:bg-rose-100 hover:text-rose-700 dark:hover:bg-rose-950/50 dark:hover:text-rose-400 text-slate-700 dark:text-slate-300 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Personal Information Form */}
              <form onSubmit={handleSaveProfile} className="space-y-5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Jane Smith"
                    className={`w-full px-4 py-2.5 rounded-xl border bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm font-medium focus:outline-hidden transition-all ${
                      fieldErrors.fullName
                        ? "border-rose-400 focus:border-rose-500"
                        : "border-slate-200 dark:border-slate-700 focus:border-brand-600"
                    }`}
                  />
                  {fieldErrors.fullName && (
                    <p className="text-[11px] text-rose-500 font-semibold mt-1">{fieldErrors.fullName}</p>
                  )}
                </div>

                {/* Email (Read-only with modal trigger) */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                      Primary Email Address
                    </label>
                    <button
                      type="button"
                      onClick={() => setEmailModalOpen(true)}
                      className="text-xs font-bold text-brand-600 dark:text-brand-400 hover:underline cursor-pointer"
                    >
                      Change Email
                    </button>
                  </div>
                  <div className="flex items-center gap-3 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-slate-600 dark:text-slate-300 text-sm font-medium">
                    <Mail className="w-4 h-4 text-slate-400" />
                    <span>{profile?.email || "No email assigned"}</span>
                    <span className="ml-auto px-2 py-0.5 text-[10px] font-bold rounded-lg bg-brand-100 dark:bg-brand-950 text-brand-700 dark:text-brand-400 border border-brand-200 dark:border-brand-800">
                      Verified
                    </span>
                  </div>
                </div>

                {/* Meta details */}
                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-slate-500 dark:text-slate-400">
                  <div className="flex items-center gap-2">
                    <Shield className="w-4 h-4 text-brand-600 dark:text-brand-400" />
                    <span>Role: <strong className="text-slate-900 dark:text-white">SUPER ADMINISTRATOR</strong></span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-slate-400" />
                    <span>
                      Account Created:{" "}
                      <strong className="text-slate-900 dark:text-white">
                        {profile?.createdAt ? formatDate(profile.createdAt) : "Active"}
                      </strong>
                    </span>
                  </div>
                </div>

                {/* Save Button */}
                <div className="flex justify-end gap-3 pt-4">
                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="px-6 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold transition-all shadow-md shadow-brand-600/20 flex items-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    {savingProfile ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                    <span>{savingProfile ? "Saving..." : "Save Profile Changes"}</span>
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* ========================================== */}
          {/* TAB 2: SECURITY SETTINGS */}
          {/* ========================================== */}
          {activeTab === "security" && (
            <div className="space-y-6 animate-in fade-in duration-200">
              {/* Change Password Card */}
              <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 md:p-8 shadow-xs space-y-6">
                <div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white">Password & Security</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Keep your account secure by using a strong, unique password.
                  </p>
                </div>

                <form onSubmit={handlePasswordChange} className="space-y-4 max-w-lg">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                      Current Password *
                    </label>
                    <div className="relative">
                      <input
                        type={showCurrentPw ? "text" : "password"}
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        placeholder="••••••••••••"
                        className={`w-full px-4 py-2.5 pr-10 rounded-xl border bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm font-medium focus:outline-hidden transition-all ${
                          fieldErrors.currentPassword
                            ? "border-rose-400 focus:border-rose-500"
                            : "border-slate-200 dark:border-slate-700 focus:border-brand-600"
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowCurrentPw(!showCurrentPw)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        {showCurrentPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    {fieldErrors.currentPassword && (
                      <p className="text-[11px] text-rose-500 font-semibold mt-1">{fieldErrors.currentPassword}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                      New Password *
                    </label>
                    <div className="relative">
                      <input
                        type={showNewPw ? "text" : "password"}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="••••••••••••"
                        className={`w-full px-4 py-2.5 pr-10 rounded-xl border bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm font-medium focus:outline-hidden transition-all ${
                          fieldErrors.newPassword
                            ? "border-rose-400 focus:border-rose-500"
                            : "border-slate-200 dark:border-slate-700 focus:border-brand-600"
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPw(!showNewPw)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        {showNewPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    {fieldErrors.newPassword && (
                      <p className="text-[11px] text-rose-500 font-semibold mt-1">{fieldErrors.newPassword}</p>
                    )}

                    {/* Password Strength Indicator */}
                    {newPassword && (
                      <div className="mt-2.5 space-y-1.5">
                        <div className="flex items-center justify-between text-[11px] font-bold">
                          <span className="text-slate-500">Strength:</span>
                          <span className="text-slate-700 dark:text-slate-300">{pwStrength.label}</span>
                        </div>
                        <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className={`h-full ${pwStrength.color} transition-all duration-300`}
                            style={{ width: `${pwStrength.score}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                      Confirm New Password *
                    </label>
                    <div className="relative">
                      <input
                        type={showConfirmPw ? "text" : "password"}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="••••••••••••"
                        className={`w-full px-4 py-2.5 pr-10 rounded-xl border bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm font-medium focus:outline-hidden transition-all ${
                          fieldErrors.confirmPassword
                            ? "border-rose-400 focus:border-rose-500"
                            : "border-slate-200 dark:border-slate-700 focus:border-brand-600"
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPw(!showConfirmPw)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        {showConfirmPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    {fieldErrors.confirmPassword && (
                      <p className="text-[11px] text-rose-500 font-semibold mt-1">{fieldErrors.confirmPassword}</p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={savingPassword}
                    className="px-6 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold transition-all shadow-md shadow-brand-600/20 flex items-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    {savingPassword ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />}
                    <span>{savingPassword ? "Updating Password..." : "Update Password"}</span>
                  </button>
                </form>
              </div>

              {/* Active Sessions & Security Audit */}
              <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 md:p-8 shadow-xs space-y-6">
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">Active Sessions</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Review devices that currently have active sessions signed in to your administrator account.
                  </p>
                </div>

                <div className="space-y-3">
                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 flex items-center justify-between">
                    <div className="flex items-center gap-3.5">
                      <div className="p-2.5 rounded-xl bg-brand-100 dark:bg-brand-950 text-brand-700 dark:text-brand-400">
                        <Laptop className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="text-xs font-bold text-slate-900 dark:text-white">
                            {sessionInfo?.currentSession.browser} on {sessionInfo?.currentSession.os}
                          </p>
                          <span className="px-2 py-0.5 text-[10px] font-bold rounded-lg bg-brand-500 text-white">
                            Current Session
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          IP: {sessionInfo?.currentSession.ip} • Colombo, Sri Lanka
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-bold text-brand-600 dark:text-brand-400">Active Now</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ========================================== */}
          {/* TAB 3: APPEARANCE SETTINGS */}
          {/* ========================================== */}
          {activeTab === "appearance" && (
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 md:p-8 shadow-xs space-y-8 animate-in fade-in duration-200">
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">Appearance & Theme</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Customize the interface theme, accent styling, and navigation layout preferences.
                </p>
              </div>

              {/* Theme Selector */}
              <div className="space-y-3">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Interface Theme
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {[
                    { id: "light", label: "Light Mode", icon: Sun, desc: "Clean light background" },
                    { id: "dark", label: "Dark Mode", icon: Moon, desc: "Sleek low-light contrast" },
                    { id: "system", label: "System Default", icon: Monitor, desc: "Sync with OS theme" },
                  ].map((t) => {
                    const Icon = t.icon;
                    const isSelected = preferences.appearance.theme === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() =>
                          handleSavePreferences({
                            appearance: {
                              ...preferences.appearance,
                              theme: t.id as any,
                            },
                          })
                        }
                        className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between space-y-3 ${
                          isSelected
                            ? "border-brand-600 bg-brand-50/50 dark:bg-brand-950/30 ring-2 ring-brand-600/20"
                            : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800/40 hover:bg-slate-50 dark:hover:bg-slate-800"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div
                            className={`p-2 rounded-xl ${
                              isSelected ? "bg-brand-600 text-white" : "bg-slate-100 dark:bg-slate-700 text-slate-500"
                            }`}
                          >
                            <Icon className="w-4 h-4" />
                          </div>
                          {isSelected && <CheckCircle2 className="w-4 h-4 text-brand-600" />}
                        </div>
                        <div>
                          <p className="text-xs font-bold text-slate-900 dark:text-white">{t.label}</p>
                          <p className="text-[11px] text-slate-400 mt-0.5">{t.desc}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Accent Color Selection */}
              <div className="space-y-3 pt-6 border-t border-slate-100 dark:border-slate-800">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Primary Brand Accent Color
                  </label>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    Select a color palette to immediately re-theme all navigation bars, buttons, badges, and highlights across the entire portal.
                  </p>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
                  {ACCENT_COLORS.map((color) => {
                    const isSelected = preferences.appearance.accentColor === color.id;
                    return (
                      <button
                        key={color.id}
                        type="button"
                        onClick={() =>
                          handleSavePreferences({
                            appearance: {
                              ...preferences.appearance,
                              accentColor: color.id as any,
                            },
                          })
                        }
                        className={`p-3.5 rounded-2xl border text-center transition-all cursor-pointer flex flex-col items-center gap-2.5 ${
                          isSelected
                            ? "border-brand-600 bg-brand-50/60 dark:bg-brand-950/40 ring-2 ring-brand-600/30 shadow-xs scale-[1.02]"
                            : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800/40 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                        }`}
                      >
                        <div
                          className="w-8 h-8 rounded-full shadow-sm flex items-center justify-center text-white transition-transform duration-200"
                          style={{ backgroundColor: color.hex }}
                        >
                          {isSelected && <Check className="w-4 h-4 stroke-[3]" />}
                        </div>
                        <span
                          className={`text-[11px] leading-tight ${
                            isSelected
                              ? "font-extrabold text-brand-700 dark:text-brand-400"
                              : "font-bold text-slate-800 dark:text-slate-200"
                          }`}
                        >
                          {color.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ========================================== */}
          {/* TAB 4: NOTIFICATIONS SETTINGS */}
          {/* ========================================== */}
          {activeTab === "notifications" && (
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 md:p-8 shadow-xs space-y-8 animate-in fade-in duration-200">
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">Notification Preferences</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Configure real-time alerts and trigger criteria for administrator event notifications.
                </p>
              </div>

              {/* Student Activity Notifications */}
              <div className="space-y-4">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Student Activity Alerts
                </h3>
                <div className="space-y-3">
                  {[
                    {
                      key: "studentRegistration",
                      title: "New Student Registration",
                      desc: "Receive alerts when a new student profile is registered.",
                    },
                    {
                      key: "newEnrollment",
                      title: "Batch Enrollment Request",
                      desc: "Notify when students enroll or are assigned to batches.",
                    },
                  ].map((item) => (
                    <div
                      key={item.key}
                      className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700 flex items-center justify-between gap-4"
                    >
                      <div>
                        <p className="text-xs font-bold text-slate-900 dark:text-white">{item.title}</p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{item.desc}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          handleSavePreferences({
                            notifications: {
                              ...preferences.notifications,
                              [item.key]: !preferences.notifications[item.key as keyof typeof preferences.notifications],
                            },
                          })
                        }
                        className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer ${
                          preferences.notifications[item.key as keyof typeof preferences.notifications]
                            ? "bg-brand-600"
                            : "bg-slate-300 dark:bg-slate-700"
                        }`}
                      >
                        <div
                          className={`w-4 h-4 rounded-full bg-white transition-transform absolute top-1 ${
                            preferences.notifications[item.key as keyof typeof preferences.notifications]
                              ? "left-6"
                              : "left-1"
                          }`}
                        />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Payment & Financial Notifications */}
              <div className="space-y-4 pt-4 border-t border-slate-100 dark:border-slate-800">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Payment & Financial Alerts
                </h3>
                <div className="space-y-3">
                  {[
                    {
                      key: "paymentReceived",
                      title: "Payment Received",
                      desc: "Instant notice when a student submits or completes a payment.",
                    },
                    {
                      key: "paymentOverdue",
                      title: "Installment Overdue Alert",
                      desc: "Get notified when an installment exceeds its due date grace period.",
                    },
                    {
                      key: "upcomingInstallment",
                      title: "Upcoming Installment Reminders",
                      desc: "Daily digest of upcoming batch installment due dates.",
                    },
                  ].map((item) => (
                    <div
                      key={item.key}
                      className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700 flex items-center justify-between gap-4"
                    >
                      <div>
                        <p className="text-xs font-bold text-slate-900 dark:text-white">{item.title}</p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{item.desc}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          handleSavePreferences({
                            notifications: {
                              ...preferences.notifications,
                              [item.key]: !preferences.notifications[item.key as keyof typeof preferences.notifications],
                            },
                          })
                        }
                        className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer ${
                          preferences.notifications[item.key as keyof typeof preferences.notifications]
                            ? "bg-brand-600"
                            : "bg-slate-300 dark:bg-slate-700"
                        }`}
                      >
                        <div
                          className={`w-4 h-4 rounded-full bg-white transition-transform absolute top-1 ${
                            preferences.notifications[item.key as keyof typeof preferences.notifications]
                              ? "left-6"
                              : "left-1"
                          }`}
                        />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Academic & System Notices */}
              <div className="space-y-4 pt-4 border-t border-slate-100 dark:border-slate-800">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Academic & Security Notices
                </h3>
                <div className="space-y-3">
                  {[
                    {
                      key: "assignmentSubmission",
                      title: "Assignment Submissions",
                      desc: "Receive alerts when students upload new assignment submissions.",
                    },
                    {
                      key: "examSubmission",
                      title: "Exam & Quiz Completions",
                      desc: "Alerts when students complete mock exams or quiz assessments.",
                    },
                    {
                      key: "securityAlerts",
                      title: "Critical Security & Audit Alerts",
                      desc: "High-priority notices for password resets and administrator login events.",
                    },
                  ].map((item) => (
                    <div
                      key={item.key}
                      className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700 flex items-center justify-between gap-4"
                    >
                      <div>
                        <p className="text-xs font-bold text-slate-900 dark:text-white">{item.title}</p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{item.desc}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          handleSavePreferences({
                            notifications: {
                              ...preferences.notifications,
                              [item.key]: !preferences.notifications[item.key as keyof typeof preferences.notifications],
                            },
                          })
                        }
                        className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer ${
                          preferences.notifications[item.key as keyof typeof preferences.notifications]
                            ? "bg-brand-600"
                            : "bg-slate-300 dark:bg-slate-700"
                        }`}
                      >
                        <div
                          className={`w-4 h-4 rounded-full bg-white transition-transform absolute top-1 ${
                            preferences.notifications[item.key as keyof typeof preferences.notifications]
                              ? "left-6"
                              : "left-1"
                          }`}
                        />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ========================================== */}
          {/* TAB 5: INSTITUTIONAL BRANDING & LOGO */}
          {/* ========================================== */}
          {activeTab === "branding" && (
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 md:p-8 shadow-xs space-y-8 animate-in fade-in duration-200">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="p-1.5 rounded-lg bg-brand-100 dark:bg-brand-950/60 text-brand-700 dark:text-brand-400">
                    <GraduationCap className="w-4 h-4" />
                  </span>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white">Institutional Branding & Logo</h2>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Upload your academy or organization logo. Changing the logo here automatically updates all student accounts, portal headers, and dashboard views in real time.
                </p>
              </div>

              {/* Global Sync Banner */}
              <div className="p-4 rounded-2xl bg-brand-50/70 dark:bg-brand-950/30 border border-brand-200/80 dark:border-brand-800/60 flex items-start gap-3">
                <div className="p-2 rounded-xl bg-brand-600 text-white shrink-0 mt-0.5 shadow-xs">
                  <Globe className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-brand-950 dark:text-brand-200">
                    Universal Real-Time Synchronization
                  </h4>
                  <p className="text-[11px] text-brand-800/80 dark:text-brand-300/80 mt-0.5 leading-relaxed">
                    Whenever an administrator uploads or changes the logo, all active student sessions, navigation bars, and mobile menus update immediately without requiring manual configuration by individual students.
                  </p>
                </div>
              </div>

              {/* Logo Management Section */}
              <div className="p-5 md:p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <ImageIcon className="w-4 h-4 text-brand-600" />
                      Platform Institution Logo
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Upload your official logo (PNG with transparent background, SVG, JPG, or WebP up to 15MB).
                    </p>
                  </div>

                  <div>
                    {systemSettings.branding.logoUrl ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-100 dark:bg-brand-950/60 text-brand-800 dark:text-brand-300 text-xs font-bold border border-brand-200 dark:border-brand-800">
                        <CheckCircle2 className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400" />
                        Custom Logo Active
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 text-xs font-semibold border border-slate-200 dark:border-slate-700">
                        Default System Icon
                      </span>
                    )}
                  </div>
                </div>

                {/* Logo Showcase & Previews */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Light Theme Preview Box */}
                  <div className="p-4 rounded-xl border border-slate-200 bg-white flex flex-col items-center justify-center min-h-[140px] text-center space-y-2 shadow-2xs">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Light Theme Preview
                    </span>
                    <div className="h-16 flex items-center justify-center p-1">
                      {systemSettings.branding.logoUrl ? (
                        <img
                          src={systemSettings.branding.logoUrl}
                          alt="Platform Logo"
                          className="max-h-14 max-w-full object-contain"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-xl bg-brand-700 flex items-center justify-center text-white shadow-xs">
                          <GraduationCap className="w-6 h-6" />
                        </div>
                      )}
                    </div>
                    <span className="text-[11px] text-slate-500 font-medium">
                      {systemSettings.branding.logoUrl ? "Custom Logo" : "Default Academy Icon"}
                    </span>
                  </div>

                  {/* Dark Theme Preview Box */}
                  <div className="p-4 rounded-xl border border-slate-800 bg-slate-900 flex flex-col items-center justify-center min-h-[140px] text-center space-y-2 shadow-2xs">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Dark Theme Preview
                    </span>
                    <div className="h-16 flex items-center justify-center p-1">
                      {systemSettings.branding.logoUrl ? (
                        <img
                          src={systemSettings.branding.logoUrl}
                          alt="Platform Logo"
                          className="max-h-14 max-w-full object-contain"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-xl bg-brand-700 flex items-center justify-center text-white shadow-xs">
                          <GraduationCap className="w-6 h-6" />
                        </div>
                      )}
                    </div>
                    <span className="text-[11px] text-slate-400 font-medium">
                      {systemSettings.branding.logoUrl ? "Custom Logo" : "Default Academy Icon"}
                    </span>
                  </div>
                </div>

                {/* Upload & Remove Controls */}
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <input
                    ref={logoInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/svg+xml"
                    onChange={handleLogoUpload}
                    className="hidden"
                    disabled={uploadingLogo}
                  />

                  <button
                    type="button"
                    onClick={() => logoInputRef.current?.click()}
                    disabled={uploadingLogo}
                    className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold transition-all shadow-md shadow-brand-600/20 flex items-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    {uploadingLogo ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <UploadCloud className="w-4 h-4" />
                    )}
                    <span>{uploadingLogo ? "Uploading & Syncing..." : "Upload New Logo"}</span>
                  </button>

                  {systemSettings.branding.logoUrl && (
                    <button
                      type="button"
                      onClick={handleRemoveLogo}
                      disabled={uploadingLogo}
                      className="px-4 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/40 text-rose-700 dark:text-rose-300 text-xs font-bold transition-all border border-rose-200 dark:border-rose-800 flex items-center gap-2 cursor-pointer disabled:opacity-60"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>Remove Logo</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Live Student Portal Header Simulation */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                    Live Header Simulation (Student View)
                  </h3>
                  <span className="text-[11px] text-slate-400">Synchronized View</span>
                </div>

                <div className="p-3 sm:p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 shadow-2xs">
                  <div className="h-14 px-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 flex items-center justify-between">
                    {/* Simulated Logo & Brand */}
                    <div className="flex items-center gap-2.5">
                      {systemSettings.branding.logoUrl ? (
                        <div className="w-8 h-8 rounded-lg overflow-hidden bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center p-0.5 shadow-2xs">
                          <img
                            src={systemSettings.branding.logoUrl}
                            alt="Logo"
                            className="w-full h-full object-contain"
                          />
                        </div>
                      ) : (
                        <div className="w-8 h-8 rounded-lg bg-brand-700 flex items-center justify-center text-white shadow-2xs">
                          <GraduationCap className="w-4 h-4" />
                        </div>
                      )}
                      <div className="flex flex-col">
                        <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5 leading-none">
                          {systemSettings.general.lmsName || "CITECH LMS"}
                          <span className="text-[9px] px-1.5 py-0.2 bg-brand-100 dark:bg-brand-950/60 text-brand-800 dark:text-brand-400 font-semibold rounded uppercase">
                            Student
                          </span>
                        </span>
                        <span className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5 leading-none">
                          {systemSettings.general.organizationName || "CITECH Learning Hub"}
                        </span>
                      </div>
                    </div>

                    {/* Simulated Right Controls */}
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400">
                        <Bell className="w-3.5 h-3.5" />
                      </div>
                      <div className="w-7 h-7 rounded-full bg-brand-700 text-white text-[10px] font-bold flex items-center justify-center shadow-xs">
                        DR
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Platform Identity & Subtitles Form */}
              <form onSubmit={handleSaveBranding} className="space-y-5 pt-2">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                      Organization / Academy Name
                    </label>
                    <input
                      type="text"
                      value={systemSettings.general.organizationName}
                      onChange={(e) =>
                        setSystemSettings({
                          ...systemSettings,
                          general: { ...systemSettings.general, organizationName: e.target.value },
                        })
                      }
                      placeholder="CITECH Learning Hub"
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-medium focus:border-brand-600 focus:outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                      LMS Platform Display Name
                    </label>
                    <input
                      type="text"
                      value={systemSettings.general.lmsName}
                      onChange={(e) =>
                        setSystemSettings({
                          ...systemSettings,
                          general: { ...systemSettings.general, lmsName: e.target.value },
                        })
                      }
                      placeholder="CITECH LMS"
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-medium focus:border-brand-600 focus:outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                      Login Tagline & Subtitle
                    </label>
                    <input
                      type="text"
                      value={systemSettings.branding.loginTagline}
                      onChange={(e) =>
                        setSystemSettings({
                          ...systemSettings,
                          branding: { ...systemSettings.branding, loginTagline: e.target.value },
                        })
                      }
                      placeholder="Sign in to view your records and study modules"
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-medium focus:border-brand-600 focus:outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                      Portal Display Title
                    </label>
                    <input
                      type="text"
                      value={systemSettings.branding.portalTitle}
                      onChange={(e) =>
                        setSystemSettings({
                          ...systemSettings,
                          branding: { ...systemSettings.branding, portalTitle: e.target.value },
                        })
                      }
                      placeholder="MedLMS Admin Control Suite"
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-medium focus:border-brand-600 focus:outline-hidden"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                    Footer Copyright & Attribution Text
                  </label>
                  <input
                    type="text"
                    value={systemSettings.branding.footerText}
                    onChange={(e) =>
                      setSystemSettings({
                        ...systemSettings,
                        branding: { ...systemSettings.branding, footerText: e.target.value },
                      })
                    }
                    placeholder="© 2026 CITECH LMS. All rights reserved."
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-medium focus:border-brand-600 focus:outline-hidden"
                  />
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    disabled={savingSystem}
                    className="px-6 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold transition-all shadow-md shadow-brand-600/20 flex items-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    {savingSystem ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                    <span>{savingSystem ? "Saving & Syncing..." : "Save Branding Settings"}</span>
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* ========================================== */}
          {/* TAB 6: DATE & TIME SETTINGS */}
          {/* ========================================== */}
          {activeTab === "lms" && (
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 md:p-8 shadow-xs space-y-6 animate-in fade-in duration-200">
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">Date & Time Settings</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Configure institutional timezone and system-wide date display format.
                </p>
              </div>

              <form onSubmit={handleSaveSystemSettings} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Custom Searchable Timezone Dropdown */}
                  <div className="relative" ref={timezoneRef}>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                      System Timezone
                    </label>

                    {/* Trigger Button */}
                    <button
                      type="button"
                      onClick={() => {
                        setTimezoneDropdownOpen(!timezoneDropdownOpen);
                        setDateDropdownOpen(false);
                      }}
                      className={`w-full px-4 py-3 rounded-2xl border bg-white dark:bg-slate-800 text-left flex items-center justify-between transition-all duration-200 cursor-pointer shadow-2xs ${
                        timezoneDropdownOpen
                          ? "border-brand-600 ring-2 ring-brand-600/20 shadow-sm"
                          : "border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0 pr-2">
                        <div className="p-2 rounded-xl bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 shrink-0">
                          <Globe className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {systemSettings.general.timezone || "Select Timezone"}
                          </p>
                          <p className="text-[11px] text-slate-400 truncate">
                            {GLOBAL_TIMEZONES.find((t) => t.value === systemSettings.general.timezone)?.label || "Institutional Local Time"}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-700 text-[10px] font-bold text-slate-600 dark:text-slate-300">
                          {GLOBAL_TIMEZONES.find((t) => t.value === systemSettings.general.timezone)?.offset || "GMT"}
                        </span>
                        <ChevronDown
                          className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${
                            timezoneDropdownOpen ? "rotate-180 text-brand-600" : ""
                          }`}
                        />
                      </div>
                    </button>

                    {/* Popover Dropdown Menu */}
                    {timezoneDropdownOpen && (
                      <div className="absolute top-full left-0 right-0 mt-2 z-50 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-150 flex flex-col max-h-[380px]">
                        {/* Search Input Bar */}
                        <div className="p-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/60 sticky top-0 z-10 space-y-2.5">
                          <div className="relative">
                            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                              type="text"
                              value={timezoneSearch}
                              onChange={(e) => setTimezoneSearch(e.target.value)}
                              placeholder="Search city, country, or GMT offset (+5:30, London, Colombo...)"
                              className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-medium focus:outline-hidden focus:border-brand-600"
                              autoFocus
                            />
                          </div>

                          {/* Quick Region Pills */}
                          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-[10px] font-bold scrollbar-none">
                            {["All", "Asia", "Europe", "Middle East", "Americas", "Africa", "Pacific", "UTC"].map((reg) => (
                              <button
                                key={reg}
                                type="button"
                                onClick={() => setTimezoneRegionFilter(reg)}
                                className={`px-2.5 py-1 rounded-lg transition-all shrink-0 cursor-pointer ${
                                  timezoneRegionFilter === reg
                                    ? "bg-brand-600 text-white shadow-xs"
                                    : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-700 border border-slate-200/60 dark:border-slate-700"
                                }`}
                              >
                                {reg}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Options List */}
                        <div className="overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/60 p-1.5 flex-1">
                          {(() => {
                            const query = timezoneSearch.toLowerCase().trim();
                            const filtered = GLOBAL_TIMEZONES.filter((tz) => {
                              const matchesRegion =
                                timezoneRegionFilter === "All" || tz.region === timezoneRegionFilter;
                              const matchesSearch =
                                !query ||
                                tz.value.toLowerCase().includes(query) ||
                                tz.label.toLowerCase().includes(query) ||
                                tz.offset.toLowerCase().includes(query);
                              return matchesRegion && matchesSearch;
                            });

                            if (filtered.length === 0) {
                              return (
                                <div className="p-6 text-center text-slate-400 text-xs">
                                  <Globe className="w-6 h-6 mx-auto mb-1.5 opacity-40" />
                                  <p className="font-semibold">No timezones matched</p>
                                  <p className="text-[11px] mt-0.5">Try searching with city name or GMT offset</p>
                                </div>
                              );
                            }

                            return filtered.map((tz) => {
                              const isSelected = systemSettings.general.timezone === tz.value;
                              return (
                                <button
                                  key={tz.value}
                                  type="button"
                                  onClick={() => {
                                    setSystemSettings({
                                      ...systemSettings,
                                      general: { ...systemSettings.general, timezone: tz.value },
                                    });
                                    setTimezoneDropdownOpen(false);
                                  }}
                                  className={`w-full px-3.5 py-2.5 rounded-xl text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                                    isSelected
                                      ? "bg-brand-50 dark:bg-brand-950/60 text-brand-900 dark:text-brand-200 font-bold"
                                      : "hover:bg-slate-50 dark:hover:bg-slate-800/80 text-slate-700 dark:text-slate-300"
                                  }`}
                                >
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-2">
                                      <p className="text-xs font-bold truncate">{tz.value}</p>
                                      <span className="px-1.5 py-0.5 rounded text-[9px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-500 shrink-0">
                                        {tz.region}
                                      </span>
                                    </div>
                                    <p className="text-[11px] text-slate-400 truncate mt-0.5">{tz.label}</p>
                                  </div>

                                  <div className="flex items-center gap-2 shrink-0">
                                    <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[10px] font-bold text-slate-600 dark:text-slate-300">
                                      {tz.offset}
                                    </span>
                                    {isSelected && <Check className="w-4 h-4 text-brand-600" />}
                                  </div>
                                </button>
                              );
                            });
                          })()}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Custom Date Format Dropdown */}
                  <div className="relative" ref={dateRef}>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                      Date Display Format
                    </label>

                    {/* Trigger Button */}
                    <button
                      type="button"
                      onClick={() => {
                        setDateDropdownOpen(!dateDropdownOpen);
                        setTimezoneDropdownOpen(false);
                      }}
                      className={`w-full px-4 py-3 rounded-2xl border bg-white dark:bg-slate-800 text-left flex items-center justify-between transition-all duration-200 cursor-pointer shadow-2xs ${
                        dateDropdownOpen
                          ? "border-brand-600 ring-2 ring-brand-600/20 shadow-sm"
                          : "border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0 pr-2">
                        <div className="p-2 rounded-xl bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 shrink-0">
                          <Calendar className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {systemSettings.general.dateFormat || "DD/MM/YYYY"}
                          </p>
                          <p className="text-[11px] text-slate-400 truncate">
                            Preview: {DATE_FORMATS.find((f) => f.value === systemSettings.general.dateFormat)?.example || "10/09/2026"}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-700 text-[10px] font-bold text-slate-600 dark:text-slate-300">
                          {DATE_FORMATS.find((f) => f.value === systemSettings.general.dateFormat)?.desc.split(" ")[0] || "Standard"}
                        </span>
                        <ChevronDown
                          className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${
                            dateDropdownOpen ? "rotate-180 text-brand-600" : ""
                          }`}
                        />
                      </div>
                    </button>

                    {/* Popover Dropdown Menu */}
                    {dateDropdownOpen && (
                      <div className="absolute top-full left-0 right-0 mt-2 z-50 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-150 divide-y divide-slate-100 dark:divide-slate-800/60 p-1.5 max-h-[340px] overflow-y-auto">
                        {DATE_FORMATS.map((fmt) => {
                          const isSelected = systemSettings.general.dateFormat === fmt.value;
                          return (
                            <button
                              key={fmt.value}
                              type="button"
                              onClick={() => {
                                setSystemSettings({
                                  ...systemSettings,
                                  general: { ...systemSettings.general, dateFormat: fmt.value },
                                });
                                setDateDropdownOpen(false);
                              }}
                              className={`w-full px-3.5 py-2.5 rounded-xl text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                                isSelected
                                  ? "bg-brand-50 dark:bg-brand-950/60 text-brand-900 dark:text-brand-200 font-bold"
                                  : "hover:bg-slate-50 dark:hover:bg-slate-800/80 text-slate-700 dark:text-slate-300"
                              }`}
                            >
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-slate-900 dark:text-white font-mono">{fmt.label}</p>
                                <p className="text-[11px] text-slate-400 mt-0.5">
                                  Preview: <span className="font-semibold text-slate-700 dark:text-slate-300">{fmt.example}</span> · {fmt.desc}
                                </p>
                              </div>

                              {isSelected && <Check className="w-4 h-4 text-brand-600 shrink-0" />}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    disabled={savingSystem}
                    className="px-6 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold transition-all shadow-md shadow-brand-600/20 flex items-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    {savingSystem ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                    <span>{savingSystem ? "Saving..." : "Save Date & Time Settings"}</span>
                  </button>
                </div>
              </form>
            </div>
          )}

          {activeTab === "bank" && (
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 md:p-8 shadow-xs space-y-6 animate-in fade-in duration-200">
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">Bank Transfer Details</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Every payment is made by bank transfer. These details are shown on the website and in the LMS when
                  someone pays, and are included in the payment emails.
                </p>
              </div>
              <form onSubmit={handleSaveSystemSettings} className="space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {(
                    [
                      ["bankName", "Bank", "e.g. Commercial Bank of Ceylon"],
                      ["bankBranch", "Branch", "e.g. Colombo Fort"],
                      ["bankAccountName", "Account name", "e.g. CITECH Learning Hub (Pvt) Ltd"],
                      ["bankAccountNumber", "Account number", "e.g. 1000 1234 5678"],
                    ] as const
                  ).map(([key, label, placeholder]) => (
                    <label key={key} className="block">
                      <span className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">{label}</span>
                      <input
                        value={(systemSettings.payment as Record<string, unknown>)[key] as string ?? ""}
                        onChange={(e) =>
                          setSystemSettings((prev) => ({ ...prev, payment: { ...prev.payment, [key]: e.target.value } }))
                        }
                        placeholder={placeholder}
                        maxLength={120}
                        className="w-full px-4 py-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
                      />
                    </label>
                  ))}
                </div>
                <label className="block">
                  <span className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">Instructions (optional)</span>
                  <textarea
                    rows={3}
                    value={systemSettings.payment.bankInstructions ?? ""}
                    onChange={(e) =>
                      setSystemSettings((prev) => ({ ...prev, payment: { ...prev.payment, bankInstructions: e.target.value } }))
                    }
                    maxLength={500}
                    placeholder="e.g. Write your name and the payment reference on the slip, then upload a clear photo or PDF."
                    className="w-full px-4 py-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
                  />
                </label>
                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    disabled={savingSystem}
                    className="px-6 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold transition-all shadow-md shadow-brand-600/20 flex items-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    {savingSystem ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                    <span>{savingSystem ? "Saving..." : "Save Bank Details"}</span>
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>

      {/* ========================================== */}
      {/* CHANGE EMAIL MODAL */}
      {/* ========================================== */}
      {emailModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 max-w-md w-full p-6 sm:p-7 shadow-2xl space-y-6">
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">Change Primary Email</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Enter your new email address and confirm your current administrator password to authorize the change.
              </p>
            </div>

            <form onSubmit={handleEmailChange} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Current Email
                </label>
                <input
                  type="email"
                  disabled
                  value={profile?.email || ""}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800 text-slate-500 text-xs font-medium cursor-not-allowed"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  New Email Address *
                </label>
                <input
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="admin.new@citech.example"
                  className={`w-full px-4 py-2.5 rounded-xl border bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm font-medium focus:outline-hidden ${
                    fieldErrors.newEmail
                      ? "border-rose-400 focus:border-rose-500"
                      : "border-slate-200 dark:border-slate-700 focus:border-brand-600"
                  }`}
                />
                {fieldErrors.newEmail && (
                  <p className="text-[11px] text-rose-500 font-semibold mt-1">{fieldErrors.newEmail}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Confirm Current Password *
                </label>
                <input
                  type="password"
                  value={emailPwConfirm}
                  onChange={(e) => setEmailPwConfirm(e.target.value)}
                  placeholder="••••••••••••"
                  className={`w-full px-4 py-2.5 rounded-xl border bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm font-medium focus:outline-hidden ${
                    fieldErrors.emailPwConfirm
                      ? "border-rose-400 focus:border-rose-500"
                      : "border-slate-200 dark:border-slate-700 focus:border-brand-600"
                  }`}
                />
                {fieldErrors.emailPwConfirm && (
                  <p className="text-[11px] text-rose-500 font-semibold mt-1">{fieldErrors.emailPwConfirm}</p>
                )}
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setEmailModalOpen(false);
                    setFieldErrors({});
                  }}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEmail}
                  className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold transition-all shadow-md shadow-brand-600/20 flex items-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {savingEmail ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  <span>{savingEmail ? "Verifying..." : "Update Email"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
