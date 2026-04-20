export interface ISCClientOptions {
  projectKey: string;
  ingestUrl?: string;
  wsUrl?: string;
}

export interface SignalInput {
  id?: string;           // ULID — auto-generated if omitted
  source: string;
  type: string;
  payload: Record<string, unknown>;
  traceId?: string;
  parentId?: string;
  tags?: string[];
  emittedAt?: string;    // ISO 8601 — defaults to now
  schemaV?: string;
}

export interface SignalEvent {
  id: string;
  source: string;
  type: string;
  payload: Record<string, unknown>;
  traceId: string;
  parentId?: string;
  tags: string[];
  emittedAt: string;
  ingestedAt: string;
}

export type SignalListener = (signal: SignalEvent) => void;
export type StatusListener = (status: "connected" | "disconnected" | "reconnecting", reason?: string) => void;
