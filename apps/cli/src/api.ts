import { readConfig } from "./config";

const DEFAULT_API = "https://api.isc.dev/v1";

export function apiClient() {
  const { token, apiUrl } = readConfig();
  const base = apiUrl ?? DEFAULT_API;

  // API key takes priority (for CI/CD)
  const apiKey = process.env.ISC_API_KEY;

  async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      ...(options.headers as Record<string, string>),
    };

    if (apiKey) {
      headers["X-ISC-API-Key"] = apiKey;
    } else if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    const res = await fetch(`${base}${path}`, { ...options, headers });
    const body = await res.json();
    if (!res.ok || !body.ok) {
      throw new Error(body.error ?? `HTTP ${res.status}`);
    }
    return body.data as T;
  }

  return { request };
}
