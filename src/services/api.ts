/**
 * API client configuration and fetch wrapper for CITECH LMS Frontend
 */

import { authStorage, refreshAccessToken } from "@/lib/auth-api";

import { withBasePath } from "@/lib/basePath";
const RAW_API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";
const cleanBase = RAW_API_URL.replace(/\/$/, "");
const API_HOST = cleanBase.endsWith("/api") ? cleanBase.slice(0, -4) : cleanBase;

/**
 * Backend origin without the trailing /api segment. Exported so callers that
 * build a plain <a href> (downloads, redirects) resolve it the same way
 * apiRequest does, instead of re-deriving it from the env var.
 */
export const API_ORIGIN = API_HOST;

export class ApiError extends Error {
  statusCode: number;
  data?: unknown;

  constructor(message: string, statusCode: number, data?: unknown) {
    super(message);
    this.name = "ApiError";
    this.statusCode = statusCode;
    this.data = data;
  }
}

/**
 * Get stored authentication token from canonical authStorage
 */
export function getAuthToken(): string | null {
  return authStorage.getAccessToken();
}

/**
 * Generic API request function with standard error handling and automatic token refresh
 */
export async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const cleanEndpoint = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;
  const fullPath = cleanEndpoint.startsWith("/api/") || cleanEndpoint === "/api"
    ? cleanEndpoint
    : `/api${cleanEndpoint}`;
  const url = `${API_HOST}${fullPath}`;
  const token = getAuthToken();

  const isFormData = typeof FormData !== "undefined" && options.body instanceof FormData;
  const headers: HeadersInit = {
    ...(isFormData ? {} : { "Content-Type": "application/json" }),
    ...(options.headers || {}),
  };

  if (token) {
    (headers as Record<string, string>)["Authorization"] = `Bearer ${token}`;
  }

  // Update activity timestamp
  authStorage.setLastActive();

  try {
    let response = await fetch(url, {
      ...options,
      headers,
    });

    let jsonResponse: Record<string, unknown> | null = null;
    try {
      jsonResponse = (await response.json()) as Record<string, unknown>;
    } catch {
      // Non-JSON response
    }

    // Auto-refresh token on 401 Unauthorized
    if (response.status === 401) {
      const newToken = await refreshAccessToken();
      if (newToken) {
        (headers as Record<string, string>)["Authorization"] = `Bearer ${newToken}`;
        response = await fetch(url, {
          ...options,
          headers,
        });
        try {
          jsonResponse = (await response.json()) as Record<string, unknown>;
        } catch {
          jsonResponse = null;
        }
      } else {
        authStorage.clearAuth();
        if (typeof window !== "undefined" && !window.location.pathname.includes("/login")) {
          window.location.href = withBasePath("/login?reason=session_expired");
        }
      }
    }

    if (!response.ok) {
      let errorMessage = "An unexpected error occurred.";
      if (jsonResponse && typeof jsonResponse.message === "string") {
        errorMessage = jsonResponse.message;
      } else if (response.status === 401) {
        errorMessage = "You must be signed in to perform this action.";
      } else if (response.status === 403) {
        errorMessage = "You do not have administrative permissions to perform this action.";
      } else if (response.status === 404) {
        errorMessage = "The requested resource was not found.";
      } else if (response.status === 409) {
        errorMessage = "A conflict occurred with existing records.";
      } else if (response.status === 500) {
        errorMessage = "A server error occurred. Please try again later.";
      }

      throw new ApiError(errorMessage, response.status, jsonResponse);
    }

    return jsonResponse as T;
  } catch (error: unknown) {
    if (error instanceof ApiError) {
      throw error;
    }
    // Network / offline error
    throw new ApiError(
      "Unable to connect to the backend server. Please ensure the backend is running.",
      0,
      error
    );
  }
}
