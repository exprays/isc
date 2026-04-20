import { readConfig } from "./config";

const DEFAULT_API = "https://api.isc.dev/v1";

export function apiClient() {
  const { token, apiUrl } = readConfig();
  const base = apiUrl ?? DEFAULT_API;

  async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
    const res = await fetch(`${base}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        Authorization:  `Bearer ${token}`,
        ...options.headers,
      },
    });

    const body = await res.json();
    if (!res.ok || !body.ok) {
      throw new Error(body.error ?? `HTTP ${res.status}`);
    }
    return body.data as T;
  }

  return { request };
}
