import {
  StudentMaterial,
  StudentMaterialFilters,
  StudentMaterialsResult,
} from "../types/studentMaterial.types";
import { apiRequest, API_ORIGIN } from "./api";
import { authFetch } from "../lib/auth-api";

interface StudentMaterialsApiResponse {
  success: boolean;
  message: string;
  data: StudentMaterial[];
  courses: StudentMaterialsResult["courses"];
  weeks: StudentMaterialsResult["weeks"];
  pagination: StudentMaterialsResult["pagination"];
}

/**
 * Course materials the signed-in student may open.
 * Calls GET /api/students/materials
 */
export async function getMyMaterials(
  filters: StudentMaterialFilters = {}
): Promise<StudentMaterialsResult> {
  const params = new URLSearchParams();

  if (filters.page) params.append("page", filters.page.toString());
  if (filters.limit) params.append("limit", filters.limit.toString());
  if (filters.search) params.append("search", filters.search);
  if (filters.courseId) params.append("courseId", filters.courseId.toString());
  if (filters.batchId) params.append("batchId", filters.batchId.toString());
  if (filters.moduleId) params.append("moduleId", filters.moduleId.toString());
  if (filters.weekNumber !== undefined) {
    params.append("weekNumber", String(filters.weekNumber));
  }
  if (filters.category) params.append("category", filters.category);
  if (filters.materialType) params.append("materialType", filters.materialType);

  const queryString = params.toString() ? `?${params.toString()}` : "";
  const response = await apiRequest<StudentMaterialsApiResponse>(
    `/api/students/materials${queryString}`
  );

  return {
    materials: response.data || [],
    courses: response.courses || [],
    weeks: response.weeks || [],
    pagination: response.pagination || {
      page: filters.page || 1,
      limit: filters.limit || 20,
      total: response.data ? response.data.length : 0,
      totalPages: 1,
    },
  };
}

/**
 * Record that the student opened a material.
 * Calls POST /api/students/materials/:materialId/opened
 */
export async function markMaterialOpened(materialId: number): Promise<void> {
  await apiRequest<{ success: boolean }>(
    `/api/students/materials/${materialId}/opened`,
    { method: "POST", body: JSON.stringify({}) }
  );
}

/**
 * Absolute URL for a material's authorised download endpoint.
 *
 * Not usable as a plain link: the endpoint requires a Bearer token, which a
 * browser navigation cannot send. Use openMaterial instead.
 */
export function getMaterialDownloadUrl(downloadPath: string): string {
  return `${API_ORIGIN}${downloadPath}`;
}

/**
 * Ask the backend for a short-lived signed URL for a material.
 *
 * Sent over an authenticated fetch because the endpoint re-checks enrollment,
 * deadline, download permission and payment before it will issue anything.
 */
export async function getMaterialSignedUrl(downloadPath: string): Promise<string> {
  const response = await authFetch(`${API_ORIGIN}${downloadPath}?redirect=false`);

  if (!response.ok) {
    let message = "Could not open this material.";
    try {
      const body = await response.json();
      if (body && typeof body.message === "string") message = body.message;
    } catch {
      /* not JSON */
    }
    throw new Error(message);
  }

  const body = await response.json();
  const url = body?.data?.url;
  if (typeof url !== "string" || url === "") {
    throw new Error("Could not open this material.");
  }
  return url;
}

/**
 * Open a material in a new tab.
 *
 * The tab is opened synchronously on the click and only then pointed at the
 * signed URL: opening it after the await would be treated as an unrequested
 * popup and blocked. The file is navigated to rather than fetched because R2
 * serves it without a CORS header, so reading it from script is not possible.
 *
 * @param downloadPath the authorised path the API supplied for this material
 * @returns null on success, or a message to show the student
 */
export async function openMaterial(downloadPath: string): Promise<string | null> {
  const tab = window.open("", "_blank", "noopener,noreferrer");

  try {
    const url = await getMaterialSignedUrl(downloadPath);
    if (tab) {
      tab.location.href = url;
    } else {
      // Popups blocked: fall back to navigating the current tab.
      window.location.href = url;
    }
    return null;
  } catch (error) {
    if (tab) tab.close();
    return error instanceof Error ? error.message : "Could not open this material.";
  }
}
