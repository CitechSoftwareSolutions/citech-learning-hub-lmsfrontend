/**
 * Format an ISO date string to "21 Sep 2026"
 */
export function formatBatchDate(dateString: string | null | undefined): string | null {
  if (!dateString) return null;
  try {
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return null;
    return d.toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return null;
  }
}

/**
 * Format a batch timeline for table and card views:
 * - If both exist: "21 Sep 2026 — 21 Dec 2026"
 * - If only start exists: "Starts 21 Sep 2026"
 * - If only end exists: "Ends 21 Dec 2026"
 * - If neither exists: "Not set"
 */
export function formatBatchTimeline(
  startDate: string | null | undefined,
  endDate: string | null | undefined
): string {
  const start = formatBatchDate(startDate);
  const end = formatBatchDate(endDate);

  if (start && end) {
    return `${start} — ${end}`;
  }
  if (start) {
    return `Starts ${start}`;
  }
  if (end) {
    return `Ends ${end}`;
  }
  return "Not set";
}

/**
 * Calculate human-readable duration between start and end date (e.g. "13 weeks" or "91 days")
 * Derived strictly in memory from real start and end dates.
 */
export function calculateBatchDuration(
  startDate: string | null | undefined,
  endDate: string | null | undefined
): string | null {
  if (!startDate || !endDate) return null;
  try {
    const start = new Date(startDate);
    const end = new Date(endDate);
    if (isNaN(start.getTime()) || isNaN(end.getTime()) || end < start) return null;

    const diffMs = end.getTime() - start.getTime();
    const days = Math.round(diffMs / (1000 * 60 * 60 * 24));
    if (days <= 0) return null;

    if (days % 7 === 0) {
      const weeks = days / 7;
      return `${weeks} ${weeks === 1 ? "week" : "weeks"}`;
    }
    if (days >= 14) {
      const weeks = Math.round(days / 7);
      return `${weeks} weeks (${days} days)`;
    }
    return `${days} ${days === 1 ? "day" : "days"}`;
  } catch {
    return null;
  }
}

/**
 * Return today's calendar date in local YYYY-MM-DD format
 */
export function getLocalTodayString(): string {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Return the calendar date immediately following the given date in local YYYY-MM-DD format
 */
export function getNextDayString(dateStr: string): string {
  const parts = dateStr.split("-");
  if (parts.length === 3) {
    const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    if (!isNaN(d.getTime())) {
      d.setDate(d.getDate() + 1);
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      return `${year}-${month}-${day}`;
    }
  }
  return dateStr;
}
