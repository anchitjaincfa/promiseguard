"use client";

import { useCallback, useState, useSyncExternalStore } from "react";
import type { AuditAction, AuditEvent } from "../lib/audit";
import {
  getBrowserDemoStore,
  SERVER_DEMO_SNAPSHOT,
  type AppendOptions,
  type DemoStore,
  type DemoStoreSnapshot,
} from "../lib/demo-store";

export interface UseDemoStoreResult extends DemoStoreSnapshot {
  append(action: AuditAction, options: Omit<AppendOptions, "expectedHead"> & { expectedHead?: string | null }): AuditEvent;
  reset(expectedHead?: string | null): void;
  exportLog(): string;
}

export function resolveExpectedHead(
  expectedHead: string | null | undefined,
  snapshotHead: string | null,
): string | null {
  return expectedHead === undefined ? snapshotHead : expectedHead;
}

/**
 * SSR-safe access to the browser demo audit log. Server rendering always sees
 * an immutable empty snapshot; the client subscribes after hydration.
 */
export function useDemoStore(providedStore?: DemoStore): UseDemoStoreResult {
  const [store] = useState(() => providedStore ?? getBrowserDemoStore());
  const snapshot = useSyncExternalStore(store.subscribe, store.getSnapshot, () => SERVER_DEMO_SNAPSHOT);

  const append = useCallback(
    (
      action: AuditAction,
      options: Omit<AppendOptions, "expectedHead"> & { expectedHead?: string | null },
    ) => store.append(action, { ...options, expectedHead: resolveExpectedHead(options.expectedHead, snapshot.head) }),
    [store, snapshot.head],
  );
  const reset = useCallback((expectedHead?: string | null) => store.reset(expectedHead), [store]);
  const exportLog = useCallback(() => store.exportLog(), [store]);

  return { ...snapshot, append, reset, exportLog };
}
