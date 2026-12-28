import type { ApiResponse } from "../types";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "/api/v1";

console.log("ENV:", import.meta.env.VITE_API_BASE_URL);
console.log("API BASE URL:", API_BASE_URL);

interface RequestOptions extends RequestInit {
  skipRefresh?: boolean;
}

export async function apiRequest<T>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<ApiResponse<T>> {
  const { skipRefresh = false, headers, body, ...rest } = options;

  const isFormData = body instanceof FormData;
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...rest,
    body,
    credentials: "include",
    headers: {
      ...(isFormData ? {} : { "Content-Type": "application/json" }),
      ...headers,
    },
  });

  if (response.status === 401 && !skipRefresh) {
    const refreshRes = await fetch(`${API_BASE_URL}/user/refresh-token`, {
      method: "POST",
      credentials: "include",
    });

    if (refreshRes.ok) {
      return apiRequest<T>(endpoint, { ...options, skipRefresh: true });
    }
  }

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data?.message || "Request failed");
  }

  return data as ApiResponse<T>;
}
