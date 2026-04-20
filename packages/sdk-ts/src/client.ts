import { monotonicFactory } from "ulid";

import type {
  ISCClientOptions,
  SignalInput,
  SignalEvent,
  SignalListener,
  StatusListener,
} from "./types";

const generateULID = monotonicFactory();

const DEFAULT_INGEST = "https://ingest.isc.dev/v1";
const DEFAULT_WS     = "wss://ws.isc.dev/ws";

export class ISCClient {
  private projectKey: string;
  private ingestUrl: string;
  private wsUrl: string;

  private ws: WebSocket | null = null;
  private signalListeners: SignalListener[] = [];
  private statusListeners: StatusListener[] = [];
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 10;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private wsTokenFetcher: (() => Promise<string>) | null = null;

  constructor(options: ISCClientOptions) {
    this.projectKey = options.projectKey;
    this.ingestUrl  = options.ingestUrl ?? DEFAULT_INGEST;
    this.wsUrl      = options.wsUrl ?? DEFAULT_WS;
  }

  // ── Emit ────────────────────────────────────────────────────────────────────

  async emit(signal: SignalInput): Promise<{ ok: boolean; id: string }> {
    const id = signal.id ?? generateULID();
    const body = {
      ...signal,
      id,
      emittedAt:  signal.emittedAt ?? new Date().toISOString(),
      schemaV:    signal.schemaV ?? "1.0.0",
      tags:       signal.tags ?? [],
      traceId:    signal.traceId ?? id,
    };

    const res = await fetch(`${this.ingestUrl}/signals`, {
      method: "POST",
      headers: {
        "Content-Type":      "application/json",
        "X-ISC-Project-Key": this.projectKey,
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: res.statusText }));
      throw new Error(`ISC emit failed: ${err.error ?? res.status}`);
    }

    return { ok: true, id };
  }

  async emitBatch(signals: SignalInput[]): Promise<{ ok: boolean; ids: string[] }> {
    const prepared = signals.map((s) => {
      const id = s.id ?? generateULID();
      return {
        ...s,
        id,
        emittedAt: s.emittedAt ?? new Date().toISOString(),
        schemaV:   s.schemaV ?? "1.0.0",
        tags:      s.tags ?? [],
        traceId:   s.traceId ?? id,
      };
    });

    const res = await fetch(`${this.ingestUrl}/signals/batch`, {
      method: "POST",
      headers: {
        "Content-Type":      "application/json",
        "X-ISC-Project-Key": this.projectKey,
      },
      body: JSON.stringify({ signals: prepared }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: res.statusText }));
      throw new Error(`ISC batch emit failed: ${err.error ?? res.status}`);
    }

    const data = await res.json();
    return { ok: true, ids: data.ids };
  }

  // ── Subscribe / Listen ───────────────────────────────────────────────────────

  /**
   * Subscribe to the live signal stream for this project.
   * @param tokenFetcher  Async function that returns a one-time WS token
   *                      from your backend (POST /ws-token).
   */
  subscribe(tokenFetcher: () => Promise<string>): this {
    this.wsTokenFetcher = tokenFetcher;
    this.connect();
    return this;
  }

  on(event: "signal", listener: SignalListener): this;
  on(event: "status", listener: StatusListener): this;
  on(event: "signal" | "status", listener: SignalListener | StatusListener): this {
    if (event === "signal") this.signalListeners.push(listener as SignalListener);
    if (event === "status") this.statusListeners.push(listener as StatusListener);
    return this;
  }

  unsubscribe(): void {
    this.maxReconnectAttempts = 0;
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    this.ws?.close();
    this.ws = null;
  }

  private async connect() {
    if (!this.wsTokenFetcher) return;

    this.emitStatus("reconnecting");

    try {
      const token = await this.wsTokenFetcher();
      const url   = `${this.wsUrl}?token=${encodeURIComponent(token)}`;

      this.ws = new WebSocket(url);

      this.ws.onopen = () => {
        this.reconnectAttempts = 0;
        this.emitStatus("connected");
      };

      this.ws.onmessage = (ev) => {
        try {
          const msg = JSON.parse(ev.data as string);
          if (msg.type === "connected") return;
          if (msg.type === "disconnected") {
            this.emitStatus("disconnected", msg.reason);
            return;
          }
          this.signalListeners.forEach((l) => l(msg as SignalEvent));
        } catch {
          // non-JSON message — ignore
        }
      };

      this.ws.onclose = () => this.scheduleReconnect();
      this.ws.onerror = () => this.scheduleReconnect();
    } catch (err) {
      console.error("[ISC] ws connect error:", err);
      this.scheduleReconnect();
    }
  }

  private scheduleReconnect() {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      this.emitStatus("disconnected", "max_retries_exceeded");
      return;
    }

    const delay = Math.min(1000 * 2 ** this.reconnectAttempts, 30_000);
    this.reconnectAttempts++;

    console.info(
      `[ISC] reconnecting in ${delay}ms (attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts})`
    );
    this.emitStatus("reconnecting");
    this.reconnectTimer = setTimeout(() => this.connect(), delay);
  }

  private emitStatus(status: "connected" | "disconnected" | "reconnecting", reason?: string) {
    this.statusListeners.forEach((l) => l(status, reason));
  }
}
