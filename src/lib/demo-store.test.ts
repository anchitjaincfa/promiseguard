import { describe, expect, it, vi } from "vitest";
import { decodeAuditLog, StaleAuditHeadError } from "./audit";
import {
  DEFAULT_DEMO_STORAGE_KEY,
  DemoStore,
  MemoryStorage,
  type NotificationChannel,
} from "./demo-store";

class TestChannel implements NotificationChannel {
  listener: (() => void) | undefined;
  postMessage = vi.fn();
  addEventListener(_type: "message", listener: () => void): void {
    this.listener = listener;
  }
  removeEventListener(): void {
    this.listener = undefined;
  }
}

describe("DemoStore", () => {
  it("rejects an append based on a stale head", () => {
    const storage = new MemoryStorage();
    const store = new DemoStore({ storage });
    store.append(
      { type: "acknowledge", targetId: "S01" },
      {
        expectedHead: null,
        actor: "alice",
        id: "first",
        recordedAt: "2026-10-01T00:00:00.000Z",
      },
    );

    expect(() =>
      store.append(
        { type: "reopen", targetId: "S01" },
        {
          expectedHead: null,
          actor: "bob",
          id: "stale",
          recordedAt: "2026-10-02T00:00:00.000Z",
        },
      ),
    ).toThrow(StaleAuditHeadError);
    expect(decodeAuditLog(store.exportLog()).envelope.events).toHaveLength(1);
  });

  it("surfaces corrupt storage and can export and reset it", () => {
    const storage = new MemoryStorage();
    storage.setItem(DEFAULT_DEMO_STORAGE_KEY, '{"schemaVersion":2,"events":[');
    const store = new DemoStore({ storage });

    expect(store.getSnapshot().error).toMatch(/valid JSON/);
    expect(store.exportLog()).toContain('"events"');
    store.reset();
    expect(store.getSnapshot()).toMatchObject({ head: null, error: null, events: [] });
  });

  it("notifies same-tab subscribers and other tabs after append", () => {
    const channel = new TestChannel();
    const store = new DemoStore({ storage: new MemoryStorage(), channel });
    const listener = vi.fn();
    store.subscribe(listener);

    store.append(
      { type: "tamper", reason: "exercise the demo" },
      {
        expectedHead: null,
        actor: "tester",
        id: "event-1",
        recordedAt: "2026-10-01T00:00:00.000Z",
      },
    );
    expect(listener).toHaveBeenCalledOnce();
    expect(channel.postMessage).toHaveBeenCalledWith({
      type: "changed",
      key: DEFAULT_DEMO_STORAGE_KEY,
    });

    channel.listener?.();
    expect(listener).toHaveBeenCalledTimes(2);
  });
});
