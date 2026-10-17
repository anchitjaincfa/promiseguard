import {
  appendAuditEvent,
  auditHead,
  AUDIT_SCHEMA_VERSION,
  decodeAuditLog,
  encodeAuditLog,
  HASH_ALGORITHM,
  initialDemoState,
  replayAuditEvents,
  StaleAuditHeadError,
  type AuditAction,
  type AuditEnvelope,
  type AuditEvent,
  type DemoState,
} from "./audit";

export const DEFAULT_DEMO_STORAGE_KEY = "promiseguard:demo:audit";
export const DEFAULT_DEMO_CHANNEL = "promiseguard:demo:audit:changed";

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface NotificationChannel {
  postMessage(message: unknown): void;
  addEventListener(type: "message", listener: () => void): void;
  removeEventListener(type: "message", listener: () => void): void;
  close?(): void;
}

export interface DemoStoreSnapshot {
  events: readonly AuditEvent[];
  head: string | null;
  state: DemoState;
  error: string | null;
}

export interface AppendOptions {
  expectedHead: string | null;
  actor: string;
  recordedAt?: string;
  id?: string;
}

export interface DemoStoreOptions {
  storage: StorageLike;
  storageKey?: string;
  channel?: NotificationChannel | null;
  now?: () => string;
  createId?: () => string;
  subscribeToExternalChanges?: (listener: () => void) => () => void;
}

const EMPTY_EVENTS: readonly AuditEvent[] = Object.freeze([]);
export const SERVER_DEMO_SNAPSHOT: DemoStoreSnapshot = Object.freeze({
  events: EMPTY_EVENTS,
  head: null,
  state: Object.freeze(initialDemoState()),
  error: null,
});

let fallbackId = 0;

function defaultId(): string {
  if (typeof globalThis.crypto?.randomUUID === "function") return globalThis.crypto.randomUUID();
  fallbackId += 1;
  return `demo-${Date.now().toString(36)}-${fallbackId.toString(36)}`;
}

function emptyEnvelope(): AuditEnvelope {
  return { schemaVersion: AUDIT_SCHEMA_VERSION, hashAlgorithm: HASH_ALGORITHM, events: [] };
}

export class DemoStore {
  readonly #storage: StorageLike;
  readonly #storageKey: string;
  readonly #channel: NotificationChannel | null;
  readonly #now: () => string;
  readonly #createId: () => string;
  readonly #listeners = new Set<() => void>();
  readonly #channelListener: () => void;
  readonly #unsubscribeExternal?: () => void;
  #lastRaw: string | null | undefined;
  #snapshot: DemoStoreSnapshot | undefined;
  #storageReadError: string | undefined;

  constructor(options: DemoStoreOptions) {
    this.#storage = options.storage;
    this.#storageKey = options.storageKey ?? DEFAULT_DEMO_STORAGE_KEY;
    this.#channel = options.channel ?? null;
    this.#now = options.now ?? (() => new Date().toISOString());
    this.#createId = options.createId ?? defaultId;
    this.#channelListener = () => this.#changed();
    this.#channel?.addEventListener("message", this.#channelListener);
    this.#unsubscribeExternal = options.subscribeToExternalChanges?.(() => this.#changed());
  }

  readonly subscribe = (listener: () => void): (() => void) => {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  };

  readonly getSnapshot = (): DemoStoreSnapshot => {
    let raw: string | null;
    try {
      raw = this.#storage.getItem(this.#storageKey);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (message === this.#storageReadError && this.#snapshot) return this.#snapshot;
      this.#storageReadError = message;
      this.#lastRaw = undefined;
      this.#snapshot = this.#errorSnapshot(error);
      return this.#snapshot;
    }
    this.#storageReadError = undefined;
    if (raw === this.#lastRaw && this.#snapshot) return this.#snapshot;

    if (raw === null) {
      this.#lastRaw = null;
      this.#snapshot = {
        events: EMPTY_EVENTS,
        head: null,
        state: initialDemoState(),
        error: null,
      };
      return this.#snapshot;
    }

    try {
      const { envelope } = decodeAuditLog(raw);
      this.#lastRaw = raw;
      this.#snapshot = {
        events: Object.freeze([...envelope.events]),
        head: auditHead(envelope.events),
        state: replayAuditEvents(envelope.events),
        error: null,
      };
      return this.#snapshot;
    } catch (error) {
      this.#lastRaw = raw;
      this.#snapshot = this.#errorSnapshot(error);
      return this.#snapshot;
    }
  };

  append(action: AuditAction, options: AppendOptions): AuditEvent {
    const events = this.#readVerified();
    const next = appendAuditEvent(
      events,
      {
        id: options.id ?? this.#createId(),
        actor: options.actor,
        recordedAt: options.recordedAt ?? this.#now(),
        action,
      },
      options.expectedHead,
    );
    // Re-read immediately before the write. This catches intervening synchronous
    // writes; localStorage itself cannot provide a cross-tab atomic transaction.
    const latest = this.#readVerified();
    const latestHead = auditHead(latest);
    if (latestHead !== options.expectedHead) throw new StaleAuditHeadError(options.expectedHead, latestHead);
    this.#storage.setItem(this.#storageKey, encodeAuditLog(next));
    this.#publish();
    return next[next.length - 1];
  }

  reset(expectedHead?: string | null): void {
    if (expectedHead !== undefined) {
      const actual = auditHead(this.#readVerified());
      if (actual !== expectedHead) throw new StaleAuditHeadError(expectedHead, actual);
    }
    this.#storage.removeItem(this.#storageKey);
    this.#publish();
  }

  exportLog(): string {
    return this.#storage.getItem(this.#storageKey) ?? JSON.stringify(emptyEnvelope());
  }

  dispose(): void {
    this.#channel?.removeEventListener("message", this.#channelListener);
    this.#channel?.close?.();
    this.#unsubscribeExternal?.();
    this.#listeners.clear();
  }

  #readVerified(): AuditEvent[] {
    const raw = this.#storage.getItem(this.#storageKey);
    if (raw === null) return [];
    const { envelope, migrated } = decodeAuditLog(raw);
    if (migrated) this.#storage.setItem(this.#storageKey, encodeAuditLog(envelope.events));
    return envelope.events;
  }

  #errorSnapshot(error: unknown): DemoStoreSnapshot {
    return {
      events: EMPTY_EVENTS,
      head: null,
      state: initialDemoState(),
      error: error instanceof Error ? error.message : String(error),
    };
  }

  #publish(): void {
    this.#channel?.postMessage({ type: "changed", key: this.#storageKey });
    this.#changed();
  }

  #changed(): void {
    this.#lastRaw = undefined;
    this.#snapshot = undefined;
    this.#storageReadError = undefined;
    for (const listener of this.#listeners) listener();
  }
}

export class MemoryStorage implements StorageLike {
  readonly #values = new Map<string, string>();

  getItem(key: string): string | null {
    return this.#values.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.#values.set(key, value);
  }

  removeItem(key: string): void {
    this.#values.delete(key);
  }
}

let browserStore: DemoStore | undefined;

export function getBrowserDemoStore(): DemoStore {
  if (typeof window === "undefined") {
    return new DemoStore({ storage: new MemoryStorage() });
  }
  if (browserStore) return browserStore;

  let channel: BroadcastChannel | null = null;
  if (typeof BroadcastChannel !== "undefined") channel = new BroadcastChannel(DEFAULT_DEMO_CHANNEL);
  const subscribeToExternalChanges = (listener: () => void) => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === DEFAULT_DEMO_STORAGE_KEY) listener();
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  };
  let storage: StorageLike;
  try {
    storage = window.localStorage;
    storage.getItem(DEFAULT_DEMO_STORAGE_KEY);
  } catch {
    storage = new MemoryStorage();
  }
  browserStore = new DemoStore({
    storage,
    channel,
    subscribeToExternalChanges,
  });
  return browserStore;
}
