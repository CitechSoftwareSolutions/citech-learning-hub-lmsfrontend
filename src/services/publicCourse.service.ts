/**
 * No-login API calls for the public free-courses page.
 *
 * These deliberately use plain fetch instead of apiRequest: apiRequest attaches
 * the signed-in user's token and tries a refresh on 401, neither of which an
 * anonymous visitor has or needs.
 */

import { API_ORIGIN } from "./api";
import { PublicFreeCourse } from "../types/course.types";

async function publicGet<T>(path: string): Promise<T> {
  const response = await fetch(`${API_ORIGIN}${path}`, { cache: "no-store" });
  let json: { success?: boolean; message?: string; data?: T } | null = null;
  try {
    json = await response.json();
  } catch {
    // Non-JSON response
  }
  if (!response.ok || !json || json.success === false) {
    const error = new Error(json?.message || "Unable to load free courses right now.") as Error & { statusCode?: number };
    error.statusCode = response.status;
    throw error;
  }
  return json.data as T;
}

/** Every active free course. Calls GET /api/public/free-courses */
export async function getPublicFreeCourses(): Promise<PublicFreeCourse[]> {
  return (await publicGet<PublicFreeCourse[]>("/api/public/free-courses")) || [];
}

/** One active free course. Calls GET /api/public/free-courses/:courseId */
export async function getPublicFreeCourse(courseId: number): Promise<PublicFreeCourse> {
  return await publicGet<PublicFreeCourse>(`/api/public/free-courses/${courseId}`);
}
