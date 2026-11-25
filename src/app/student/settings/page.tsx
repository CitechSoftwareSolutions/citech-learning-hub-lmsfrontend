"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  User,
  Shield,
  Palette,
  Bell,
  Sliders,
  Globe,
  Mail,
  Phone,
  Calendar,
  MapPin,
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
  BookOpen,
  Check,
  RefreshCw,
  Sun,
  Moon,
  Monitor,
  ChevronDown,
  Search,
  Clock,
  LayoutGrid,
  List,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { LearningLoader } from "@/components/common/LearningLoader";
import {
  fetchStudentProfile,
  updateStudentProfile,
  uploadStudentAvatar,
  removeStudentAvatar,
  changeStudentPassword,
  changeStudentEmail,
  fetchStudentSessionInfo,
  fetchStudentPreferences,
  saveStudentPreferences,
  StudentProfileData,
  StudentPreferences,
  StudentSessionInfo,
} from "@/lib/student-settings-api";
import { setStoredDateFormat, setStoredTimezone, formatDate } from "@/lib/date-utils";
import { applyStudentTheme, applyStudentAccent } from "@/lib/theme-utils";

type StudentSettingsTab =
  | "profile"
  | "security"
  | "appearance"
  | "dateTime"
  | "notifications"
  | "learning";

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

export default function StudentSettingsPage() {
  const { user, updateUser } = useAuth();
  const [activeTab, setActiveTab] = useState<StudentSettingsTab>("profile");
  const [initialLoading, setInitialLoading] = useState(true);

  // Profile Form State
  const [profile, setProfile] = useState<StudentProfileData | null>(null);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [dob, setDob] = useState("");
  const [address, setAddress] = useState("");
  const [guardianName, setGuardianName] = useState("");
  const [guardianPhone, setGuardianPhone] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  // Security Form State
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
  const [showEmailPwConfirm, setShowEmailPwConfirm] = useState(false);
  const [savingEmail, setSavingEmail] = useState(false);

  // Sessions State
  const [sessionInfo, setSessionInfo] = useState<StudentSessionInfo | null>(null);

  // Preferences State
  const [preferences, setPreferences] = useState<StudentPreferences>({
    appearance: {
      theme: "light",
      accentColor: "blue",
      sidebarPreference: "expanded",
    },
    dateTime: {
      timezone: "Asia/Colombo (GMT+05:30)",
      timeFormat: "12-hour",
      dateFormat: "DD/MM/YYYY",
    },
    notifications: {
      assignments: { newAssignment: true, deadlineReminder: true, resultPublished: true },
      exams: { upcomingExam: true, examReminder: true, resultAvailable: true },
      courses: { newMaterial: true, announcements: true, liveSessionUpdates: true },
      payments: { installmentReminder: true, paymentOverdue: true, paymentConfirmation: true },
      channels: { inApp: true, email: true },
    },
    learning: {
      defaultCourseView: "grid",
      resumeBehavior: "resume_last",
      autoplayNext: true,
      autoMarkComplete: true,
    },
  });
  const [savingPreferences, setSavingPreferences] = useState(false);

  // Dropdown states for Date & Time
  const [timezoneDropdownOpen, setTimezoneDropdownOpen] = useState(false);
  const [timezoneSearch, setTimezoneSearch] = useState("");
  const [timezoneRegionFilter, setTimezoneRegionFilter] = useState("All");
  const [dateDropdownOpen, setDateDropdownOpen] = useState(false);
  const timezoneRef = useRef<HTMLDivElement>(null);
  const dateRef = useRef<HTMLDivElement>(null);

  // Notifications / Toast
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const showToast = (message: string, type: "success" | "error" = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4500);
  };

  // Close dropdowns on outside click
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

  // Initial load
  useEffect(() => {
    async function loadData() {
      try {
        setInitialLoading(true);
        const [profileRes, prefsRes, sessionRes] = await Promise.allSettled([
          fetchStudentProfile(),
          fetchStudentPreferences(),
          fetchStudentSessionInfo(),
        ]);

        if (profileRes.status === "fulfilled") {
          const p = profileRes.value;
          setProfile(p);
          setFullName(p.fullName || "");
          setPhone(p.phone || "");
          setDob(p.student?.dob ? new Date(p.student.dob).toISOString().split("T")[0] : "");
          setAddress(p.student?.address || "");
          setGuardianName(p.student?.guardianName || "");
          setGuardianPhone(p.student?.guardianPhone || "");
        }

        if (prefsRes.status === "fulfilled") {
          let savedAccent: "blue" | "teal" | "sapphire" | "violet" | "amber" | "black" = "blue";
          let savedTheme: "light" | "dark" | "system" = "light";
          if (typeof window !== "undefined") {
            const localAcc = localStorage.getItem("citech_student_accent_color") as typeof savedAccent | null;
            const localTh = localStorage.getItem("citech_student_theme_mode") as typeof savedTheme | null;
            if (localAcc) {
              savedAccent = localAcc;
            } else if (prefsRes.value.appearance?.accentColor) {
              savedAccent = prefsRes.value.appearance.accentColor as any;
            }

            if (localTh) {
              savedTheme = localTh;
            } else if (prefsRes.value.appearance?.theme) {
              savedTheme = prefsRes.value.appearance.theme as any;
            }
          } else {
            savedAccent = (prefsRes.value.appearance?.accentColor as any) || "blue";
            savedTheme = (prefsRes.value.appearance?.theme as any) || "light";
          }

          setPreferences({
            ...prefsRes.value,
            appearance: {
              ...prefsRes.value.appearance,
              accentColor: savedAccent,
              theme: savedTheme,
            },
          });
          if (prefsRes.value.dateTime?.dateFormat) setStoredDateFormat(prefsRes.value.dateTime.dateFormat);
          if (prefsRes.value.dateTime?.timezone) setStoredTimezone(prefsRes.value.dateTime.timezone);
        }

        if (sessionRes.status === "fulfilled") {
          setSessionInfo(sessionRes.value);
        }
      } catch (err: any) {
        showToast(err.message || "Failed to load settings", "error");
      } finally {
        setInitialLoading(false);
      }
    }
    loadData();
  }, []);

  // Theme application helper
  const applyThemeMode = (theme: "light" | "dark" | "system") => {
    applyStudentTheme(theme);
  };

  // Accent color helper
  const applyAccentColor = (accentId: string) => {
    applyStudentAccent(accentId);
  };

  // Save profile info
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});

    if (!fullName.trim()) {
      setFieldErrors({ fullName: "Full Name is required" });
      return;
    }

    try {
      setSavingProfile(true);
      const updated = await updateStudentProfile({
        fullName: fullName.trim(),
        phone: phone.trim() || undefined,
        dob: dob ? new Date(dob).toISOString() : undefined,
        address: address.trim() || undefined,
        guardianName: guardianName.trim() || undefined,
        guardianPhone: guardianPhone.trim() || undefined,
      });

      setProfile(updated);
      updateUser({
        fullName: updated.fullName,
        phone: updated.phone || undefined,
      });
      showToast("Profile updated successfully!");
    } catch (err: any) {
      showToast(err.message || "Failed to update profile", "error");
    } finally {
      setSavingProfile(false);
    }
  };

  // Avatar Upload
  const handleAvatarSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      showToast("Please upload a valid image file (PNG, JPG, WEBP)", "error");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showToast("Image size exceeds 5MB limit", "error");
      return;
    }

    try {
      setUploadingAvatar(true);
      const result = await uploadStudentAvatar(file);
      setProfile((prev) => (prev ? { ...prev, profileImage: result.profileImage } : null));
      updateUser({ profileImage: result.profileImage });
      showToast("Profile picture updated!");
    } catch (err: any) {
      showToast(err.message || "Failed to upload avatar", "error");
    } finally {
      setUploadingAvatar(false);
      if (avatarInputRef.current) avatarInputRef.current.value = "";
    }
  };

  // Avatar Remove
  const handleAvatarRemove = async () => {
    try {
      setUploadingAvatar(true);
      await removeStudentAvatar();
      setProfile((prev) => (prev ? { ...prev, profileImage: null } : null));
      updateUser({ profileImage: undefined });
      showToast("Profile picture removed");
    } catch (err: any) {
      showToast(err.message || "Failed to remove avatar", "error");
    } finally {
      setUploadingAvatar(false);
    }
  };

  // Password Update
  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});

    const errors: Record<string, string> = {};
    if (!currentPassword) errors.currentPassword = "Current password is required";
    if (!newPassword) errors.newPassword = "New password is required";
    else if (newPassword.length < 8) errors.newPassword = "Password must be at least 8 characters";
    if (newPassword !== confirmPassword) errors.confirmPassword = "Passwords do not match";

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    try {
      setSavingPassword(true);
      await changeStudentPassword({ currentPassword, newPassword });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      showToast("Password updated successfully!");
    } catch (err: any) {
      showToast(err.message || "Failed to change password", "error");
    } finally {
      setSavingPassword(false);
    }
  };

  // Password strength calculation
  const getPasswordStrength = (pw: string) => {
    if (!pw) return { score: 0, label: "None", color: "bg-slate-200" };
    let score = 0;
    if (pw.length >= 8) score += 25;
    if (pw.length >= 12) score += 15;
    if (/[A-Z]/.test(pw)) score += 20;
    if (/[0-9]/.test(pw)) score += 20;
    if (/[^A-Za-z0-9]/.test(pw)) score += 20;

    if (score < 40) return { score, label: "Weak", color: "bg-rose-500" };
    if (score < 75) return { score, label: "Moderate", color: "bg-amber-500" };
    return { score, label: "Strong", color: "bg-brand-500" };
  };

  const pwStrength = getPasswordStrength(newPassword);

  // Email Change
  const handleEmailChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});

    if (!newEmail.trim() || !newEmail.includes("@")) {
      setFieldErrors({ newEmail: "Please enter a valid email address" });
      return;
    }
    if (!emailPwConfirm) {
      setFieldErrors({ emailPwConfirm: "Password is required to confirm change" });
      return;
    }

    try {
      setSavingEmail(true);
      const res = await changeStudentEmail({ newEmail: newEmail.trim(), currentPassword: emailPwConfirm });
      setProfile((prev) => (prev ? { ...prev, email: res.user.email } : null));
      updateUser({ email: res.user.email });
      setEmailModalOpen(false);
      setNewEmail("");
      setEmailPwConfirm("");
      showToast("Email address updated successfully!");
    } catch (err: any) {
      showToast(err.message || "Failed to change email", "error");
    } finally {
      setSavingEmail(false);
    }
  };

  // Save Preferences
  const handleSavePreferences = async (newPrefsPartial: Partial<StudentPreferences>) => {
    const merged: StudentPreferences = {
      ...preferences,
      ...newPrefsPartial,
      appearance: { ...preferences.appearance, ...(newPrefsPartial.appearance || {}) },
      dateTime: { ...preferences.dateTime, ...(newPrefsPartial.dateTime || {}) },
      notifications: { ...preferences.notifications, ...(newPrefsPartial.notifications || {}) },
      learning: { ...preferences.learning, ...(newPrefsPartial.learning || {}) },
    };

    setPreferences(merged);

    // Synchronize local helpers
    if (newPrefsPartial.appearance?.theme) {
      applyThemeMode(newPrefsPartial.appearance.theme);
    }
    if (newPrefsPartial.appearance?.accentColor) {
      applyAccentColor(newPrefsPartial.appearance.accentColor);
    }
    if (newPrefsPartial.dateTime?.dateFormat) {
      setStoredDateFormat(newPrefsPartial.dateTime.dateFormat);
    }
    if (newPrefsPartial.dateTime?.timezone) {
      setStoredTimezone(newPrefsPartial.dateTime.timezone);
    }

    try {
      setSavingPreferences(true);
      const saved = await saveStudentPreferences(merged);
      setPreferences(saved);
      showToast("Preferences saved successfully!");
    } catch (err: any) {
      showToast(err.message || "Failed to save preferences", "error");
    } finally {
      setSavingPreferences(false);
    }
  };

  const getInitials = (name?: string) => {
    if (!name) return "ST";
    const parts = name.trim().split(" ");
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return name.slice(0, 2).toUpperCase();
  };

  const NAV_ITEMS = [
    { id: "profile" as StudentSettingsTab, label: "Personal Profile", icon: User, desc: "Name, contact & avatar" },
    { id: "security" as StudentSettingsTab, label: "Security & Login", icon: Shield, desc: "Password & active sessions" },
    { id: "appearance" as StudentSettingsTab, label: "Appearance", icon: Palette, desc: "Theme & visual palette" },
    { id: "dateTime" as StudentSettingsTab, label: "Date & Time", icon: Globe, desc: "Timezone & format preferences" },
    { id: "notifications" as StudentSettingsTab, label: "Notifications", icon: Bell, desc: "Study & payment alerts" },
    { id: "learning" as StudentSettingsTab, label: "Learning Preferences", icon: BookOpen, desc: "Course layout & resume" },
  ];

  if (initialLoading) {
    return (
      <main className="flex-1 p-6 md:p-10 max-w-7xl mx-auto w-full min-h-[450px] flex items-center justify-center">
        <LearningLoader
          size={60}
          speed={2.2}
          text="Loading Student Settings..."
          variant="card"
        />
      </main>
    );
  }

  return (
    <main className="flex-1 p-4 md:p-8 lg:p-10 max-w-7xl mx-auto w-full min-h-screen font-sans text-slate-900 dark:text-slate-100">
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
                Student Settings & Preferences
              </h1>
            </div>
            <p className="text-xs md:text-sm text-slate-500 dark:text-slate-400">
              Manage your personal account, security credentials, appearance, notifications, and learning experience.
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
                  ? "bg-brand-50 dark:bg-brand-950/60 border border-brand-200 dark:border-brand-800/80 text-brand-900 dark:text-brand-300 shadow-xs"
                  : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800"
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
              {isActive && <div className="w-1.5 h-1.5 rounded-full bg-brand-600 dark:bg-brand-400 shrink-0" />}
            </button>
          );
        })}
      </div>

      {/* Main Settings Grid Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Desktop Sidebar Navigation */}
        <div className="hidden lg:block lg:col-span-4 sticky top-6">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs space-y-1.5">
            <div className="px-3 py-2.5 mb-1">
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                Student Account Center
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

        {/* Tab Content Panels */}
        <div className="lg:col-span-8 space-y-6">
          {/* ========================================== */}
          {/* TAB 1: PERSONAL PROFILE */}
          {/* ========================================== */}
          {activeTab === "profile" && (
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 md:p-8 shadow-xs space-y-8 animate-in fade-in duration-200">
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">Personal Profile</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Manage your candidate profile information and verified avatar.
                </p>
              </div>

              {/* Avatar Upload Card */}
              <div className="flex flex-col sm:flex-row items-center gap-6 p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700">
                <div className="relative group shrink-0">
                  <div className="w-20 h-20 rounded-2xl overflow-hidden bg-slate-200 dark:bg-slate-700 border-2 border-slate-300 dark:border-slate-600 flex items-center justify-center text-slate-600 dark:text-slate-300 text-xl font-black shadow-inner">
                    {profile?.profileImage ? (
                      <img
                        src={profile.profileImage}
                        alt={profile.fullName || "Student Avatar"}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span>{getInitials(profile?.fullName)}</span>
                    )}
                  </div>
                  {uploadingAvatar && (
                    <div className="absolute inset-0 bg-black/50 rounded-2xl flex items-center justify-center text-white">
                      <Loader2 className="w-6 h-6 animate-spin" />
                    </div>
                  )}
                </div>

                <div className="space-y-2 text-center sm:text-left flex-1">
                  <p className="text-xs font-bold text-slate-900 dark:text-white">Profile Photo</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                    Upload a high-resolution portrait. JPG, PNG, WEBP, or GIF up to 5MB.
                  </p>

                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
                    <input
                      type="file"
                      ref={avatarInputRef}
                      onChange={handleAvatarSelect}
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => avatarInputRef.current?.click()}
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

              {/* Profile Details Form */}
              <form onSubmit={handleSaveProfile} className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Full Name */}
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                      Candidate Full Name *
                    </label>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Jane Smith"
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm font-medium focus:border-brand-600 focus:outline-hidden"
                    />
                    {fieldErrors.fullName && (
                      <p className="text-[11px] text-rose-600 font-bold mt-1">{fieldErrors.fullName}</p>
                    )}
                  </div>

                  {/* Primary Email */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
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
                    <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-slate-600 dark:text-slate-300 text-sm">
                      <Mail className="w-4 h-4 text-slate-400 shrink-0" />
                      <span className="truncate">{profile?.email || "student@example.com"}</span>
                    </div>
                  </div>

                  {/* Contact Phone */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                      Contact Phone
                    </label>
                    <div className="relative">
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+94 77 123 4567"
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm font-medium focus:border-brand-600 focus:outline-hidden"
                      />
                      <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    </div>
                  </div>

                  {/* Student Code (Read-only) */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                      Student Registration Code
                    </label>
                    <input
                      type="text"
                      disabled
                      value={profile?.student?.studentCode || "Auto-assigned"}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/40 text-slate-500 dark:text-slate-400 text-sm font-mono"
                    />
                  </div>

                  {/* Date of Birth */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                      Date of Birth
                    </label>
                    <div className="relative">
                      <input
                        type="date"
                        value={dob}
                        onChange={(e) => setDob(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm font-medium focus:border-brand-600 focus:outline-hidden"
                      />
                      <Calendar className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    </div>
                  </div>

                  {/* Address */}
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                      Residential / Mailing Address
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="No. 123, Ward Place, Colombo 07"
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm font-medium focus:border-brand-600 focus:outline-hidden"
                      />
                      <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    </div>
                  </div>

                  {/* Emergency / Guardian Contact */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                      Emergency Contact Name
                    </label>
                    <input
                      type="text"
                      value={guardianName}
                      onChange={(e) => setGuardianName(e.target.value)}
                      placeholder="e.g. Spouse / Next of Kin"
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm font-medium focus:border-brand-600 focus:outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                      Emergency Contact Phone
                    </label>
                    <input
                      type="tel"
                      value={guardianPhone}
                      onChange={(e) => setGuardianPhone(e.target.value)}
                      placeholder="+94 77 987 6543"
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm font-medium focus:border-brand-600 focus:outline-hidden"
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-4 border-t border-slate-100 dark:border-slate-800">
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
          {/* TAB 2: SECURITY & LOGIN */}
          {/* ========================================== */}
          {activeTab === "security" && (
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 md:p-8 shadow-xs space-y-8 animate-in fade-in duration-200">
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">Security & Password</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Manage your authentication credentials and monitor active portal sessions.
                </p>
              </div>

              {/* Password Change Form */}
              <form onSubmit={handlePasswordChange} className="space-y-4 max-w-lg">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Current Password *
                  </label>
                  <div className="relative">
                    <input
                      type={showCurrentPw ? "text" : "password"}
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="••••••••••••"
                      className="w-full px-4 py-2.5 pr-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm font-medium focus:border-brand-600 focus:outline-hidden"
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurrentPw(!showCurrentPw)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-brand-600 dark:hover:text-brand-400 transition-colors cursor-pointer"
                    >
                      {showCurrentPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {fieldErrors.currentPassword && (
                    <p className="text-[11px] text-rose-600 font-bold mt-1">{fieldErrors.currentPassword}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    New Password *
                  </label>
                  <div className="relative">
                    <input
                      type={showNewPw ? "text" : "password"}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Minimum 8 characters"
                      className="w-full px-4 py-2.5 pr-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm font-medium focus:border-brand-600 focus:outline-hidden"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPw(!showNewPw)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-brand-600 dark:hover:text-brand-400 transition-colors cursor-pointer"
                    >
                      {showNewPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>

                  {/* Strength Bar */}
                  {newPassword && (
                    <div className="mt-2 space-y-1">
                      <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full transition-all duration-300 ${pwStrength.color}`}
                          style={{ width: `${pwStrength.score}%` }}
                        />
                      </div>
                      <p className="text-[11px] text-slate-400 font-medium flex justify-between">
                        <span>Password Strength:</span>
                        <span className="font-bold text-slate-700 dark:text-slate-300">{pwStrength.label}</span>
                      </p>
                    </div>
                  )}

                  {fieldErrors.newPassword && (
                    <p className="text-[11px] text-rose-600 font-bold mt-1">{fieldErrors.newPassword}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Confirm New Password *
                  </label>
                  <div className="relative">
                    <input
                      type={showConfirmPw ? "text" : "password"}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter your new password"
                      className="w-full px-4 py-2.5 pr-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm font-medium focus:border-brand-600 focus:outline-hidden"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPw(!showConfirmPw)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-brand-600 dark:hover:text-brand-400 transition-colors cursor-pointer"
                    >
                      {showConfirmPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {fieldErrors.confirmPassword && (
                    <p className="text-[11px] text-rose-600 font-bold mt-1">{fieldErrors.confirmPassword}</p>
                  )}
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={savingPassword}
                    className="px-6 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold transition-all shadow-md shadow-brand-600/20 flex items-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    {savingPassword ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />}
                    <span>{savingPassword ? "Updating Password..." : "Update Password"}</span>
                  </button>
                </div>
              </form>

              {/* Active Sessions */}
              <div className="pt-6 border-t border-slate-100 dark:border-slate-800 space-y-4">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Active Sessions & Devices</h3>
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-brand-100 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 shrink-0">
                      <Laptop className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-900 dark:text-white">
                        {sessionInfo?.currentSession.device || "Current Desktop Device"} • {sessionInfo?.currentSession.browser || "Web Browser"}
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        IP: {sessionInfo?.currentSession.ip || "127.0.0.1"} • Active Now
                      </p>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-brand-50 dark:bg-brand-950 text-brand-700 dark:text-brand-300 border border-brand-200 dark:border-brand-800">
                    Current Session
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* ========================================== */}
          {/* TAB 3: APPEARANCE (EXACTLY MATCHING ADMIN) */}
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
                    { id: "light", label: "Light Mode", icon: Sun, desc: "Clean crisp light background" },
                    { id: "dark", label: "Dark Mode", icon: Moon, desc: "Sleek low-light contrast" },
                    { id: "system", label: "System Default", icon: Monitor, desc: "Sync with OS theme" },
                  ].map((t) => {
                    const Icon = t.icon;
                    const isSelected = (preferences.appearance?.theme || "light") === t.id;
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
                    const isSelected = (preferences.appearance?.accentColor || "blue") === color.id;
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
          {/* TAB 4: DATE & TIME (NO OVERLAPS) */}
          {/* ========================================== */}
          {activeTab === "dateTime" && (
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 md:p-8 shadow-xs space-y-6 animate-in fade-in duration-200">
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">Date & Time Preferences</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Configure your preferred timezone and display formatting for lectures, assignments, and exam schedules.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Searchable Timezone Dropdown */}
                <div className="relative" ref={timezoneRef}>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                    Student Timezone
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
                          {preferences.dateTime?.timezone || "Asia/Colombo (GMT+05:30)"}
                        </p>
                        <p className="text-[11px] text-slate-400 truncate">
                          {GLOBAL_TIMEZONES.find((t) => t.value === preferences.dateTime?.timezone)?.label || "Student Local Time"}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-700 text-[10px] font-bold text-slate-600 dark:text-slate-300">
                        {GLOBAL_TIMEZONES.find((t) => t.value === preferences.dateTime?.timezone)?.offset || "GMT+05:30"}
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
                      {/* Search Input & Filter Pills Bar (Sticky Header) */}
                      <div className="p-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/60 sticky top-0 z-10 space-y-2.5 shrink-0">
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
                            const isSelected = (preferences.dateTime?.timezone || "Asia/Colombo (GMT+05:30)") === tz.value;
                            return (
                              <button
                                key={tz.value}
                                type="button"
                                onClick={() => {
                                  handleSavePreferences({
                                    dateTime: { ...preferences.dateTime, timezone: tz.value },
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
                          {preferences.dateTime?.dateFormat || "DD/MM/YYYY"}
                        </p>
                        <p className="text-[11px] text-slate-400 truncate">
                          Preview: {DATE_FORMATS.find((f) => f.value === preferences.dateTime?.dateFormat)?.example || "10/09/2026"}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-700 text-[10px] font-bold text-slate-600 dark:text-slate-300">
                        {DATE_FORMATS.find((f) => f.value === preferences.dateTime?.dateFormat)?.desc.split(" ")[0] || "Standard"}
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
                        const isSelected = (preferences.dateTime?.dateFormat || "DD/MM/YYYY") === fmt.value;
                        return (
                          <button
                            key={fmt.value}
                            type="button"
                            onClick={() => {
                              handleSavePreferences({
                                dateTime: { ...preferences.dateTime, dateFormat: fmt.value },
                              });
                              setDateDropdownOpen(false);
                            }}
                            className={`w-full px-3.5 py-2.5 rounded-xl text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                              isSelected
                                ? "bg-brand-50 dark:bg-brand-950/60 text-brand-900 dark:text-brand-200 font-bold"
                                : "hover:bg-slate-50 dark:hover:bg-slate-800/80 text-slate-700 dark:text-slate-300"
                            }`}
                          >
                            <div>
                              <p className="text-xs font-bold">{fmt.label}</p>
                              <p className="text-[11px] text-slate-400 mt-0.5">{fmt.desc}</p>
                            </div>

                            <div className="flex items-center gap-2.5 shrink-0">
                              <span className="font-mono text-xs text-slate-600 dark:text-slate-400">
                                {fmt.example}
                              </span>
                              {isSelected && <Check className="w-4 h-4 text-brand-600" />}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Time Format (12-Hour vs 24-Hour) */}
              <div className="space-y-3 pt-6 border-t border-slate-100 dark:border-slate-800">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Time Format Preference
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {[
                    { id: "12-hour", label: "12-Hour Format", example: "10:30 AM / 04:15 PM" },
                    { id: "24-hour", label: "24-Hour Military Format", example: "10:30 / 16:15" },
                  ].map((fmt) => {
                    const isSelected = (preferences.dateTime?.timeFormat || "12-hour") === fmt.id;
                    return (
                      <button
                        key={fmt.id}
                        type="button"
                        onClick={() =>
                          handleSavePreferences({
                            dateTime: { ...preferences.dateTime, timeFormat: fmt.id as any },
                          })
                        }
                        className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex items-center justify-between ${
                          isSelected
                            ? "border-brand-600 bg-brand-50/50 dark:bg-brand-950/40 ring-2 ring-brand-600/20"
                            : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800/40 hover:bg-slate-50 dark:hover:bg-slate-800"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className={`p-2 rounded-xl ${isSelected ? "bg-brand-600 text-white" : "bg-slate-100 dark:bg-slate-700 text-slate-500"}`}>
                            <Clock className="w-4 h-4" />
                          </div>
                          <div>
                            <p className="text-xs font-bold text-slate-900 dark:text-white">{fmt.label}</p>
                            <p className="text-[11px] text-slate-400 mt-0.5">{fmt.example}</p>
                          </div>
                        </div>
                        {isSelected && <Check className="w-4 h-4 text-brand-600 dark:text-brand-400 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ========================================== */}
          {/* TAB 5: NOTIFICATIONS */}
          {/* ========================================== */}
          {activeTab === "notifications" && (
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 md:p-8 shadow-xs space-y-8 animate-in fade-in duration-200">
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">Notification Preferences</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Choose which alerts and reminder notices you receive across assignments, exams, and courses.
                </p>
              </div>

              {/* Notification Categories */}
              <div className="space-y-6">
                {/* Assignments & Quizzes */}
                <div className="space-y-3">
                  <h3 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider">
                    Assignments & Quizzes
                  </h3>
                  <div className="space-y-2">
                    {[
                      { key: "newAssignment", label: "New Assignment Published", desc: "When a new coursework or task is posted for your batch" },
                      { key: "deadlineReminder", label: "Deadline Reminders", desc: "Urgent alerts 24 hours before assignment submission deadlines" },
                      { key: "resultPublished", label: "Assignment Marks & Feedback", desc: "When tutor marks and comments are published for your submission" },
                    ].map((item) => {
                      const enabled = (preferences.notifications?.assignments as any)?.[item.key] ?? true;
                      return (
                        <div
                          key={item.key}
                          className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700 flex items-center justify-between gap-4"
                        >
                          <div>
                            <p className="text-xs font-bold text-slate-900 dark:text-white">{item.label}</p>
                            <p className="text-[11px] text-slate-400 mt-0.5">{item.desc}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              handleSavePreferences({
                                notifications: {
                                  ...preferences.notifications,
                                  assignments: {
                                    ...preferences.notifications?.assignments,
                                    [item.key]: !enabled,
                                  },
                                },
                              })
                            }
                            className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer shrink-0 ${
                              enabled ? "bg-brand-600" : "bg-slate-300 dark:bg-slate-700"
                            }`}
                          >
                            <span
                              className={`w-4 h-4 rounded-full bg-white block absolute top-1 transition-transform ${
                                enabled ? "left-6" : "left-1"
                              }`}
                            />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Exams & Mocks */}
                <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                  <h3 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider">
                    Exams & Mock Tests
                  </h3>
                  <div className="space-y-2">
                    {[
                      { key: "upcomingExam", label: "Upcoming Mock Exam Schedules", desc: "Announcements of new scheduled practice exams and live mocks" },
                      { key: "examReminder", label: "Exam Starting Reminders", desc: "Alert 15 minutes before an exam window begins" },
                      { key: "resultAvailable", label: "Exam Scores & Performance Breakdowns", desc: "Instant notifications when exam results and analytics are released" },
                    ].map((item) => {
                      const enabled = (preferences.notifications?.exams as any)?.[item.key] ?? true;
                      return (
                        <div
                          key={item.key}
                          className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700 flex items-center justify-between gap-4"
                        >
                          <div>
                            <p className="text-xs font-bold text-slate-900 dark:text-white">{item.label}</p>
                            <p className="text-[11px] text-slate-400 mt-0.5">{item.desc}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              handleSavePreferences({
                                notifications: {
                                  ...preferences.notifications,
                                  exams: {
                                    ...preferences.notifications?.exams,
                                    [item.key]: !enabled,
                                  },
                                },
                              })
                            }
                            className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer shrink-0 ${
                              enabled ? "bg-brand-600" : "bg-slate-300 dark:bg-slate-700"
                            }`}
                          >
                            <span
                              className={`w-4 h-4 rounded-full bg-white block absolute top-1 transition-transform ${
                                enabled ? "left-6" : "left-1"
                              }`}
                            />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Course Announcements & Payments */}
                <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                  <h3 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider">
                    Course Announcements & Fee Reminders
                  </h3>
                  <div className="space-y-2">
                    {[
                      { key: "newMaterial", label: "New Lecture Recordings & Study Notes", desc: "When new material or videos are uploaded to your enrolled modules" },
                      { key: "installmentReminder", label: "Tuition Installment Due Reminders", desc: "Reminder notices before upcoming fee installment dates" },
                    ].map((item) => {
                      const enabled =
                        item.key === "newMaterial"
                          ? preferences.notifications?.courses?.newMaterial ?? true
                          : preferences.notifications?.payments?.installmentReminder ?? true;
                      return (
                        <div
                          key={item.key}
                          className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700 flex items-center justify-between gap-4"
                        >
                          <div>
                            <p className="text-xs font-bold text-slate-900 dark:text-white">{item.label}</p>
                            <p className="text-[11px] text-slate-400 mt-0.5">{item.desc}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              if (item.key === "newMaterial") {
                                handleSavePreferences({
                                  notifications: {
                                    ...preferences.notifications,
                                    courses: {
                                      ...preferences.notifications?.courses,
                                      newMaterial: !enabled,
                                    },
                                  },
                                });
                              } else {
                                handleSavePreferences({
                                  notifications: {
                                    ...preferences.notifications,
                                    payments: {
                                      ...preferences.notifications?.payments,
                                      installmentReminder: !enabled,
                                    },
                                  },
                                });
                              }
                            }}
                            className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer shrink-0 ${
                              enabled ? "bg-brand-600" : "bg-slate-300 dark:bg-slate-700"
                            }`}
                          >
                            <span
                              className={`w-4 h-4 rounded-full bg-white block absolute top-1 transition-transform ${
                                enabled ? "left-6" : "left-1"
                              }`}
                            />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ========================================== */}
          {/* TAB 6: LEARNING PREFERENCES */}
          {/* ========================================== */}
          {activeTab === "learning" && (
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 md:p-8 shadow-xs space-y-8 animate-in fade-in duration-200">
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">Learning Preferences</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Customize your video lecture playback behavior and default module display.
                </p>
              </div>

              {/* Course View Mode */}
              <div className="space-y-3">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                  Default Course & Module Layout
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {[
                    { id: "grid", label: "Grid Card View", icon: LayoutGrid, desc: "Visual modular cards with progress meters" },
                    { id: "list", label: "Structured List View", icon: List, desc: "Compact linear breakdown of lectures" },
                  ].map((layout) => {
                    const Icon = layout.icon;
                    const isSelected = (preferences.learning?.defaultCourseView || "grid") === layout.id;
                    return (
                      <button
                        key={layout.id}
                        type="button"
                        onClick={() =>
                          handleSavePreferences({
                            learning: { ...preferences.learning, defaultCourseView: layout.id as any },
                          })
                        }
                        className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex items-center justify-between ${
                          isSelected
                            ? "border-brand-600 bg-brand-50/50 dark:bg-brand-950/40"
                            : "border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className={`p-2 rounded-xl ${isSelected ? "bg-brand-600 text-white" : "bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300"}`}>
                            <Icon className="w-4 h-4" />
                          </div>
                          <div>
                            <p className="text-xs font-bold text-slate-900 dark:text-white">{layout.label}</p>
                            <p className="text-[11px] text-slate-400 mt-0.5">{layout.desc}</p>
                          </div>
                        </div>
                        {isSelected && <Check className="w-4 h-4 text-brand-600 dark:text-brand-400 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Video Playback Resume Behavior */}
              <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                  Video & Material Playback
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {[
                    { id: "resume_last", label: "Resume from Last Timestamp", desc: "Automatically jump to where you left off in video lectures" },
                    { id: "start_beginning", label: "Always Start from Beginning", desc: "Start video recordings from 0:00 every time" },
                  ].map((behavior) => {
                    const isSelected = (preferences.learning?.resumeBehavior || "resume_last") === behavior.id;
                    return (
                      <button
                        key={behavior.id}
                        type="button"
                        onClick={() =>
                          handleSavePreferences({
                            learning: { ...preferences.learning, resumeBehavior: behavior.id as any },
                          })
                        }
                        className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex items-center justify-between ${
                          isSelected
                            ? "border-brand-600 bg-brand-50/50 dark:bg-brand-950/40"
                            : "border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                        }`}
                      >
                        <div>
                          <p className="text-xs font-bold text-slate-900 dark:text-white">{behavior.label}</p>
                          <p className="text-[11px] text-slate-400 mt-0.5">{behavior.desc}</p>
                        </div>
                        {isSelected && <Check className="w-4 h-4 text-brand-600 dark:text-brand-400 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Autoplay & Complete Toggles */}
              <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-bold text-slate-900 dark:text-white">Autoplay Next Lecture Material</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Automatically load the next study video when current video completes
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      handleSavePreferences({
                        learning: {
                          ...preferences.learning,
                          autoplayNext: !(preferences.learning?.autoplayNext ?? true),
                        },
                      })
                    }
                    className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer shrink-0 ${
                      (preferences.learning?.autoplayNext ?? true) ? "bg-brand-600" : "bg-slate-300 dark:bg-slate-700"
                    }`}
                  >
                    <span
                      className={`w-4 h-4 rounded-full bg-white block absolute top-1 transition-transform ${
                        (preferences.learning?.autoplayNext ?? true) ? "left-6" : "left-1"
                      }`}
                    />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Change Email Modal */}
      {emailModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 md:p-8 max-w-md w-full shadow-2xl space-y-5 animate-in zoom-in-95 duration-200">
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">Change Email Address</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Enter your new email address and confirm your current password.
              </p>
            </div>

            <form onSubmit={handleEmailChange} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  New Email Address *
                </label>
                <input
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="student@example.com"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm font-medium focus:border-brand-600 focus:outline-hidden"
                />
                {fieldErrors.newEmail && (
                  <p className="text-[11px] text-rose-600 font-bold mt-1">{fieldErrors.newEmail}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Current Password *
                </label>
                <div className="relative">
                  <input
                    type={showEmailPwConfirm ? "text" : "password"}
                    value={emailPwConfirm}
                    onChange={(e) => setEmailPwConfirm(e.target.value)}
                    placeholder="Confirm current password"
                    className="w-full px-4 py-2.5 pr-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm font-medium focus:border-brand-600 focus:outline-hidden"
                  />
                  <button
                    type="button"
                    onClick={() => setShowEmailPwConfirm(!showEmailPwConfirm)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-brand-600 dark:hover:text-brand-400 transition-colors cursor-pointer"
                  >
                    {showEmailPwConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {fieldErrors.emailPwConfirm && (
                  <p className="text-[11px] text-rose-600 font-bold mt-1">{fieldErrors.emailPwConfirm}</p>
                )}
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setEmailModalOpen(false);
                    setNewEmail("");
                    setEmailPwConfirm("");
                    setFieldErrors({});
                  }}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEmail}
                  className="px-5 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold transition-all shadow-xs flex items-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {savingEmail ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
                  <span>{savingEmail ? "Updating..." : "Update Email"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
