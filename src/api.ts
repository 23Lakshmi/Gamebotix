// High-fidelity API helper matching our database-driven backend

const BASE_URL = "/api";

export function getAuthToken(): string | null {
  return localStorage.getItem("gamebotix_token");
}

export function setAuthToken(token: string) {
  localStorage.setItem("gamebotix_token", token);
}

export function removeAuthToken() {
  localStorage.removeItem("gamebotix_token");
}

interface ApiOptions {
  method?: string;
  body?: Record<string, any> | string | FormData;
  headers?: Record<string, string>;
}

export async function apiRequest(endpoint: string, options: ApiOptions = {}) {
  const token = getAuthToken();
  const headers: Record<string, string> = { ...(options.headers || {}) };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  let body: string | FormData | undefined;

  if (options.body instanceof FormData) {
    // Don't set Content-Type — browser will set it with boundary
    body = options.body;
  } else if (typeof options.body === "string") {
    headers["Content-Type"] = headers["Content-Type"] || "application/json";
    body = options.body;
  } else if (options.body && typeof options.body === "object") {
    headers["Content-Type"] = headers["Content-Type"] || "application/json";
    body = JSON.stringify(options.body);
  }

  const response = await fetch(`${BASE_URL}${endpoint}`, {
    method: options.method || "GET",
    headers,
    body,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || `HTTP error! Status: ${response.status}`);
  }

  return response.json();
}
