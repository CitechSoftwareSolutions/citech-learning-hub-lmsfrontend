import type { CourseCategory } from "../../types/course.types";

/** Course categories, in the order the website's Courses menu shows them */
export const COURSE_CATEGORIES: Array<{ value: CourseCategory; label: string }> = [
  { value: "AFTER_OL", label: "After O/L" },
  { value: "AFTER_AL", label: "After A/L" },
  { value: "PROFESSIONAL", label: "Professional" },
  { value: "UNDERGRADUATE", label: "Undergraduate" },
  { value: "POSTGRADUATE", label: "Post Graduate" },
];

/** Label of a course's category, or "No category" for older courses without one */
export function courseCategoryLabel(category?: CourseCategory | null): string {
  return COURSE_CATEGORIES.find((c) => c.value === category)?.label ?? "No category";
}
