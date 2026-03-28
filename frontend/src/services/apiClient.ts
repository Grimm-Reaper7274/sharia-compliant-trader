import type { ApiErrorPayload } from "@/types/shariah";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://127.0.0.1:3000";

export class ApiError extends Error {
  payload?: ApiErrorPayload;

  constructor(message: string, payload?: ApiErrorPayload) {
    super(message);
    this.name = "ApiError";
    this.payload = payload;
  }
}

class ApiClient {
  constructor(private readonly baseUrl: string) {}

  async request<T>(path: string, init?: RequestInit): Promise<T> {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 8000);

    try {
      const response = await fetch(`${this.baseUrl}${path}`, {
        ...init,
        headers: {
          "content-type": "application/json",
          ...(init?.headers ?? {})
        },
        signal: controller.signal
      });
      const payload = (await response.json().catch(() => null)) as T | ApiErrorPayload | null;

      if (!response.ok) {
        throw new ApiError(
          (payload as ApiErrorPayload | null)?.message ?? "Request failed.",
          (payload as ApiErrorPayload | null) ?? undefined
        );
      }

      return payload as T;
    } finally {
      window.clearTimeout(timeout);
    }
  }

  get<T>(path: string) {
    return this.request<T>(path, {
      method: "GET"
    });
  }

  post<T>(path: string, body?: unknown) {
    return this.request<T>(path, {
      method: "POST",
      body: body ? JSON.stringify(body) : undefined
    });
  }
}

export const apiClient = new ApiClient(API_BASE_URL);
