import { API_ORIGIN } from "@/services/api";
import type { CourseDeliveryOption, CourseFormat, DeliveryMode } from "@/types/course.types";
import type { StudentTeam } from "@/types/material.types";

/**
 * Utilities for course data formatting and sanitization.
 */

/**
 * Strips hidden metadata comments (e.g. <!-- METADATA: {...} -->) from course descriptions,
 * leaving only clean human-readable text.
 */
export function stripCourseMetadata(description?: string | null): string {
  if (!description) return "";
  return description.replace(/<!--\s*METADATA:[\s\S]*?-->/gi, "").trim();
}

export const COURSE_FORMATS: CourseFormat[] = ["ONLINE", "PHYSICAL"];

export const COURSE_FORMAT_LABELS: Record<CourseFormat, string> = {
  ONLINE: "Online",
  PHYSICAL: "Physical",
};

export const DELIVERY_MODE_LABELS: Record<DeliveryMode, string> = {
  INDIVIDUAL: "Individual 1-on-1",
  GROUP: "Group / Cohort",
};

/** Options saved before formats existed carry no format; they were online. */
export function deliveryOptionFormat(option: Pick<CourseDeliveryOption, "format">): CourseFormat {
  return option.format ?? "ONLINE";
}

export interface CourseFormatPricing {
  format: CourseFormat;
  label: string;
  /** Lowest price across this format's modes */
  fromPrice: number;
  options: Array<{ mode: DeliveryMode; price: number }>;
}

/**
 * A course's prices grouped by format (Online first), Individual before Group.
 * Empty for free courses and for legacy courses without delivery options.
 */
export function summarizeCoursePricing(course: {
  isFree?: boolean;
  deliveryOptions?: CourseDeliveryOption[];
}): CourseFormatPricing[] {
  if (course.isFree || !course.deliveryOptions?.length) return [];

  return COURSE_FORMATS.map((format) => {
    const options = course.deliveryOptions!
      .filter((o) => deliveryOptionFormat(o) === format)
      .map((o) => ({ mode: o.mode, price: Number(o.price) }))
      .sort((a, b) => (a.mode === b.mode ? 0 : a.mode === "INDIVIDUAL" ? -1 : 1));
    return {
      format,
      label: COURSE_FORMAT_LABELS[format],
      fromPrice: options.length ? Math.min(...options.map((o) => o.price)) : 0,
      options,
    };
  }).filter((group) => group.options.length > 0);
}

/**
 * URL of a course's cover image, or null when it has none.
 *
 * Served by a public backend route (the storage bucket is private). The cover
 * key changes on every upload, so it doubles as a cache-busting version.
 */
export function getCourseCoverUrl(courseId: number, coverImageKey?: string | null): string | null {
  if (!coverImageKey) return null;
  return `${API_ORIGIN}/api/public/courses/${courseId}/cover?v=${encodeURIComponent(coverImageKey)}`;
}

/**
 * The student teams a course offers, from its delivery options (format x mode).
 * A course without delivery options (legacy or free) is not restricted, so
 * every team is offered.
 */
export function getCourseTeams(course: {
  isFree?: boolean;
  deliveryOptions?: CourseDeliveryOption[];
} | null | undefined): StudentTeam[] {
  const all: StudentTeam[] = ["ONLINE_INDIVIDUAL", "ONLINE_GROUP", "PHYSICAL_INDIVIDUAL", "PHYSICAL_GROUP"];
  const options = course?.deliveryOptions ?? [];
  if (options.length === 0) return all;
  const offered = new Set(options.map((o) => `${deliveryOptionFormat(o)}_${o.mode}`));
  return all.filter((team) => offered.has(team));
}
