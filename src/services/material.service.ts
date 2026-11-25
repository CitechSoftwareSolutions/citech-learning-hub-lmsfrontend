import {
  Material,
  MaterialFilters,
  PaginatedMaterialsResult,
  CreateMaterialInput,
  CreateMaterialBulkInput,
  UpdateMaterialInput,
  ApiResponse,
} from "../types/material.types";
import { apiRequest, API_ORIGIN } from "./api";

/**
 * Create multiple materials in bulk.
 * Calls POST /api/materials/bulk
 */
export async function createMaterialsBulk(
  input: CreateMaterialBulkInput
): Promise<Material[]> {
  const formData = new FormData();

  const itemsPayload = input.items.map((item, index) => {
    if (item.file) {
      formData.append(`file_${index}`, item.file);
    }
    return {
      moduleId: input.moduleId,
      batchId: input.batchId,
      ...(input.batchIds && input.batchIds.length > 0 && { batchIds: input.batchIds }),
      audienceTeams: input.audienceTeams ?? [],
      category: input.category,
      materialType: input.materialType,
      weekNumber: input.weekNumber ?? undefined,
      title: item.title,
      description: input.description,
      fileUrl: item.fileUrl,
      textContent: item.textContent,
      allowDownload: input.allowDownload,
      visibility: input.visibility,
      deadlineAt: input.deadlineAt,
      status: input.status,
    };
  });

  formData.append("items", JSON.stringify(itemsPayload));

  const response = await apiRequest<ApiResponse<Material[]>>("/api/materials/bulk", {
    method: "POST",
    body: formData,
  });

  return response.data || [];
}

/**
 * Fetch paginated list of materials with optional backend filters
 * Calls GET /api/materials
 */
export async function getMaterials(
  filters: MaterialFilters = {}
): Promise<PaginatedMaterialsResult> {
  const params = new URLSearchParams();

  if (filters.page) params.append("page", filters.page.toString());
  if (filters.limit) params.append("limit", filters.limit.toString());
  if (filters.search) params.append("search", filters.search);
  if (filters.courseId) params.append("courseId", filters.courseId.toString());
  if (filters.moduleId) params.append("moduleId", filters.moduleId.toString());
  if (filters.batchId) params.append("batchId", filters.batchId.toString());
  if (filters.weekNumber !== undefined) {
    params.append("weekNumber", String(filters.weekNumber));
  }
  if (filters.category) params.append("category", filters.category);
  if (filters.materialType) params.append("materialType", filters.materialType);
  if (filters.visibility) params.append("visibility", filters.visibility);
  if (filters.status) params.append("status", filters.status);
  if (filters.allowDownload !== undefined) {
    params.append("allowDownload", String(filters.allowDownload));
  }
  if (filters.uploadedBy) params.append("uploadedBy", filters.uploadedBy.toString());
  if (filters.uploadedFrom) params.append("uploadedFrom", filters.uploadedFrom);
  if (filters.uploadedTo) params.append("uploadedTo", filters.uploadedTo);
  if (filters.deadlineFrom) params.append("deadlineFrom", filters.deadlineFrom);
  if (filters.deadlineTo) params.append("deadlineTo", filters.deadlineTo);
  if (filters.sortBy) params.append("sortBy", filters.sortBy);
  if (filters.sortOrder) params.append("sortOrder", filters.sortOrder);

  const queryString = params.toString() ? `?${params.toString()}` : "";
  const response = await apiRequest<ApiResponse<Material[]>>(
    `/api/materials${queryString}`
  );

  return {
    data: response.data || [],
    pagination: response.pagination || {
      page: filters.page || 1,
      limit: filters.limit || 20,
      total: response.data ? response.data.length : 0,
      totalPages: 1,
    },
  };
}

/**
 * Fetch a single material by ID
 * Calls GET /api/materials/:materialId
 */
export async function getMaterialById(materialId: number): Promise<Material> {
  const response = await apiRequest<ApiResponse<Material>>(
    `/api/materials/${materialId}`
  );
  return response.data;
}

/**
 * Create a new material.
 *
 * Carries an uploaded file (PDF / DOCUMENT / IMAGE), an external URL (LINK) or
 * typed summary text (TEXT, which the backend renders into a PDF).
 * Calls POST /api/materials
 */
export async function createMaterial(
  input: CreateMaterialInput
): Promise<Material> {
  const formData = new FormData();

  formData.append("moduleId", input.moduleId.toString());
  formData.append("batchId", input.batchId.toString());
  if (input.batchIds && input.batchIds.length > 0) {
    formData.append("batchIds", JSON.stringify(input.batchIds));
  }
  formData.append("audienceTeams", JSON.stringify(input.audienceTeams ?? []));
  formData.append("category", input.category);
  formData.append("materialType", input.materialType);
  formData.append("title", input.title);

  if (input.weekNumber !== undefined && input.weekNumber !== null) {
    formData.append("weekNumber", input.weekNumber.toString());
  }

  if (input.description) {
    formData.append("description", input.description);
  }
  if (input.file) {
    formData.append("file", input.file);
  }
  if (input.fileUrl) {
    formData.append("fileUrl", input.fileUrl);
  }
  if (input.textContent) {
    formData.append("textContent", input.textContent);
  }
  if (input.allowDownload !== undefined) {
    formData.append("allowDownload", String(input.allowDownload));
  }
  if (input.pageCount !== undefined && input.pageCount !== null) {
    formData.append("pageCount", input.pageCount.toString());
  }
  if (input.version !== undefined && input.version !== null) {
    formData.append("version", input.version.toString());
  }
  if (input.visibility) {
    formData.append("visibility", input.visibility);
  }
  if (input.deadlineAt) {
    formData.append("deadlineAt", input.deadlineAt);
  }
  if (input.status) {
    formData.append("status", input.status);
  }

  const response = await apiRequest<ApiResponse<Material>>("/api/materials", {
    method: "POST",
    body: formData,
  });

  return response.data;
}

/**
 * Update an existing material
 * Calls PATCH /api/materials/:materialId
 */
export async function updateMaterial(
  materialId: number,
  input: UpdateMaterialInput
): Promise<Material> {
  const formData = new FormData();

  if (input.audienceTeams !== undefined) formData.append("audienceTeams", JSON.stringify(input.audienceTeams));
  if (input.title) formData.append("title", input.title);
  if (input.description !== undefined) formData.append("description", input.description);
  if (input.moduleId) formData.append("moduleId", input.moduleId.toString());
  if (input.batchId) formData.append("batchId", input.batchId.toString());
  if (input.category) formData.append("category", input.category);
  if (input.materialType) formData.append("materialType", input.materialType);
  // An explicit null unfiles the material from its week; undefined leaves it be.
  if (input.weekNumber !== undefined) {
    formData.append("weekNumber", input.weekNumber === null ? "" : input.weekNumber.toString());
  }
  if (input.file) formData.append("file", input.file);
  if (input.fileUrl) formData.append("fileUrl", input.fileUrl);
  if (input.textContent !== undefined) formData.append("textContent", input.textContent);
  if (input.allowDownload !== undefined) {
    formData.append("allowDownload", String(input.allowDownload));
  }
  if (input.pageCount !== undefined && input.pageCount !== null) {
    formData.append("pageCount", input.pageCount.toString());
  }
  if (input.version !== undefined && input.version !== null) {
    formData.append("version", input.version.toString());
  }
  if (input.visibility) formData.append("visibility", input.visibility);
  if (input.deadlineAt) formData.append("deadlineAt", input.deadlineAt);
  if (input.status) formData.append("status", input.status);

  const response = await apiRequest<ApiResponse<Material>>(
    `/api/materials/${materialId}`,
    {
      method: "PATCH",
      body: formData,
    }
  );

  return response.data;
}

/**
 * Delete a material
 * Calls DELETE /api/materials/:materialId
 */
export async function deleteMaterial(materialId: number): Promise<void> {
  await apiRequest<ApiResponse<unknown>>(`/api/materials/${materialId}`, {
    method: "DELETE",
  });
}

/**
 * Build the backend download redirect URL for a material.
 *
 * The endpoint answers with a 302 to a short-lived presigned R2 URL, so this
 * link must not be cached or shared.
 */
export function getMaterialDownloadUrl(materialId: number): string {
  return `${API_ORIGIN}/api/materials/${materialId}/download`;
}
