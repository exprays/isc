/**
 * ISC API Client — typed fetch wrapper for Go API gateway.
 * All requests go through the Next.js proxy at /api/[...path]
 * which attaches the Supabase JWT automatically.
 */

export type ApiResponse<T> = {
  ok: boolean;
  data: T;
  meta?: { page?: number; total?: number; limit?: number };
  error?: { code: string; message: string };
};

class ApiClient {
  private baseUrl: string;

  constructor() {
    this.baseUrl = "/api";
  }

  private async request<T>(
    method: string,
    path: string,
    body?: unknown,
  ): Promise<ApiResponse<T>> {
    const opts: RequestInit = {
      method,
      headers: { "Content-Type": "application/json" },
    };
    if (body && method !== "GET") {
      opts.body = JSON.stringify(body);
    }

    const res = await fetch(`${this.baseUrl}/${path}`, opts);
    const data = await res.json();
    return data;
  }

  get<T>(path: string) {
    return this.request<T>("GET", path);
  }

  post<T>(path: string, body?: unknown) {
    return this.request<T>("POST", path, body);
  }

  put<T>(path: string, body?: unknown) {
    return this.request<T>("PUT", path, body);
  }

  delete<T>(path: string) {
    return this.request<T>("DELETE", path);
  }
}

export const api = new ApiClient();

// ─── Pipeline Types ──────────────────────────────────────────────────────────

export type PipelineData = {
  id: string;
  name: string;
  status: "DRAFT" | "ACTIVE" | "ARCHIVED";
  version: number;
  graph: { nodes: any[]; edges: any[] };
  created_at?: string;
  updated_at?: string;
  run_count?: number;
  last_run_at?: string;
  success_rate?: number;
};

export type PipelineCommit = {
  id: string;
  version: number;
  message: string | null;
  author_id: string;
  created_at: string;
};

export type PipelineRun = {
  id: string;
  signal_id: string;
  status: string;
  started_at: string;
  finished_at: string | null;
  duration_ms: number | null;
  error: string | null;
  shadow: boolean;
};

export type UnitDefinition = {
  id: string;
  name: string;
  type: string;
  displayName: string;
  description: string;
  version: string;
  schema: Record<string, unknown>;
  builtIn: boolean;
};

// ─── Pipeline API Helpers ────────────────────────────────────────────────────

export function pipelinesPath(orgSlug: string, projectId: string) {
  return `orgs/${orgSlug}/projects/${projectId}/pipelines`;
}

export function pipelinePath(orgSlug: string, projectId: string, pipelineId: string) {
  return `orgs/${orgSlug}/projects/${projectId}/pipelines/${pipelineId}`;
}
