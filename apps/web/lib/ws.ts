import { env } from "@isc/env";

type SignalEvent = {
  id: string;
  source: string;
  type: string;
  payload: Record<string, unknown>;
  traceId: string;
  parentId?: string;
  tags: string[];
  emittedAt: string;
  ingestedAt: string;
};

type WSStatus = "connecting" | "connected" | "disconnected" | "reconnecting";

type WSOptions = {
  projectId: string;
  getToken: () => Promise<string>;
  onSignal: (signal: SignalEvent) => void;
  onStatus: (status: WSStatus, reason?: string) => void;
  maxReconnectAttempts?: number;
};

export class SignalStream {
  private opts: WSOptions;
  private ws: WebSocket | null = null;
  private attempts = 0;
  private maxAttempts: number;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private stopped = false;

  constructor(opts: WSOptions) {
    this.opts       = opts;
    this.maxAttempts = opts.maxReconnectAttempts ?? 10;
  }

  async start() {
    this.stopped = false;
    await this.connect();
  }

  stop() {
    this.stopped = true;
    if (this.timer) clearTimeout(this.timer);
    this.ws?.close();
    this.ws = null;
  }

  private async connect() {
    this.opts.onStatus("connecting");
    try {
      const token = await this.opts.getToken();
      const wsUrl = `${env.NEXT_PUBLIC_WS_URL ?? "wss://ws.isc.dev"}/ws?token=${encodeURIComponent(token)}`;

      this.ws = new WebSocket(wsUrl);

      this.ws.onopen = () => {
        this.attempts = 0;
        this.opts.onStatus("connected");
        console.info("[ISC] signal stream connected");
      };

      this.ws.onmessage = (ev) => {
        try {
          const msg = JSON.parse(ev.data);
          if (msg.type === "connected" || msg.type === "disconnected") return;
          this.opts.onSignal(msg as SignalEvent);
        } catch {}
      };

      this.ws.onclose = () => {
        if (!this.stopped) this.scheduleReconnect();
      };

      this.ws.onerror = () => {
        if (!this.stopped) this.scheduleReconnect();
      };
    } catch (err) {
      console.error("[ISC] ws connect error:", err);
      this.scheduleReconnect();
    }
  }

  private scheduleReconnect() {
    if (this.stopped || this.attempts >= this.maxAttempts) {
      this.opts.onStatus("disconnected", "max_retries_exceeded");
      return;
    }
    const delay = Math.min(1000 * 2 ** this.attempts, 30_000);
    this.attempts++;
    console.info(`[ISC] reconnecting in ${delay}ms (attempt ${this.attempts}/${this.maxAttempts})`);
    this.opts.onStatus("reconnecting");
    this.timer = setTimeout(() => this.connect(), delay);
  }
}
