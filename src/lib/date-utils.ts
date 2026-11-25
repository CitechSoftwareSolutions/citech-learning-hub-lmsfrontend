/**
 * Global Date & Time Utilities for CITECH LMS
 * Dynamically respects the configured Date Format and System Timezone
 */

import { useState, useEffect, useCallback } from "react";

export const DEFAULT_DATE_FORMAT = "DD/MM/YYYY";
export const DEFAULT_TIMEZONE = "Asia/Colombo (GMT+05:30)";

export function getStoredDateFormat(): string {
  if (typeof window === "undefined") return DEFAULT_DATE_FORMAT;
  try {
    return localStorage.getItem("citech_date_format") || DEFAULT_DATE_FORMAT;
  } catch (e) {
    return DEFAULT_DATE_FORMAT;
  }
}

export function getStoredTimezone(): string {
  if (typeof window === "undefined") return DEFAULT_TIMEZONE;
  try {
    return localStorage.getItem("citech_system_timezone") || DEFAULT_TIMEZONE;
  } catch (e) {
    return DEFAULT_TIMEZONE;
  }
}

export function setStoredDateFormat(format: string): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem("citech_date_format", format);
    window.dispatchEvent(new Event("citech_date_format_updated"));
  } catch (e) {}
}

export function setStoredTimezone(timezone: string): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem("citech_system_timezone", timezone);
    window.dispatchEvent(new Event("citech_date_format_updated"));
  } catch (e) {}
}

/**
 * Format a Date object or ISO date string according to the configured system date format
 */
export function formatDate(
  dateInput?: string | Date | number | null,
  customFormat?: string
): string {
  if (!dateInput) return "N/A";
  const date = typeof dateInput === "string" || typeof dateInput === "number" ? new Date(dateInput) : dateInput;
  if (isNaN(date.getTime())) return typeof dateInput === "string" ? dateInput : "N/A";

  const format = customFormat || getStoredDateFormat();
  const d = date.getDate();
  const dd = String(d).padStart(2, "0");
  const m = date.getMonth() + 1;
  const mm = String(m).padStart(2, "0");
  const yyyy = date.getFullYear();

  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];
  const shortMonthNames = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
  ];

  switch (format) {
    case "DD/MM/YYYY":
      return `${dd}/${mm}/${yyyy}`;
    case "MM/DD/YYYY":
      return `${mm}/${dd}/${yyyy}`;
    case "YYYY-MM-DD":
      return `${yyyy}-${mm}-${dd}`;
    case "D MMMM YYYY":
      return `${d} ${monthNames[m - 1]} ${yyyy}`;
    case "MMM D, YYYY":
      return `${shortMonthNames[m - 1]} ${d}, ${yyyy}`;
    case "DD.MM.YYYY":
      return `${dd}.${mm}.${yyyy}`;
    case "YYYY/MM/DD":
      return `${yyyy}/${mm}/${dd}`;
    default:
      return `${dd}/${mm}/${yyyy}`;
  }
}

/**
 * Format a Date object or ISO date string with both date and time (12-hour AM/PM)
 */
export function formatDateTime(
  dateInput?: string | Date | number | null,
  customFormat?: string
): string {
  if (!dateInput) return "N/A";
  const date = typeof dateInput === "string" || typeof dateInput === "number" ? new Date(dateInput) : dateInput;
  if (isNaN(date.getTime())) return typeof dateInput === "string" ? dateInput : "N/A";

  const datePart = formatDate(date, customFormat);
  const hours = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, "0");
  const ampm = hours >= 12 ? "PM" : "AM";
  const formattedHours = hours % 12 || 12;

  return `${datePart} ${formattedHours}:${minutes} ${ampm}`;
}

/**
 * React hook to reactively subscribe to the global date format & timezone
 */
export function useSystemDateFormat() {
  const [dateFormat, setDateFormat] = useState<string>(getStoredDateFormat());
  const [timezone, setTimezone] = useState<string>(getStoredTimezone());

  useEffect(() => {
    const handleUpdate = () => {
      setDateFormat(getStoredDateFormat());
      setTimezone(getStoredTimezone());
    };

    window.addEventListener("citech_date_format_updated", handleUpdate);
    window.addEventListener("storage", handleUpdate);
    return () => {
      window.removeEventListener("citech_date_format_updated", handleUpdate);
      window.removeEventListener("storage", handleUpdate);
    };
  }, []);

  const format = useCallback(
    (dateInput?: string | Date | number | null, customFmt?: string) => {
      return formatDate(dateInput, customFmt || dateFormat);
    },
    [dateFormat]
  );

  const formatWithTime = useCallback(
    (dateInput?: string | Date | number | null, customFmt?: string) => {
      return formatDateTime(dateInput, customFmt || dateFormat);
    },
    [dateFormat]
  );

  return {
    dateFormat,
    timezone,
    formatDate: format,
    formatDateTime: formatWithTime,
  };
}
