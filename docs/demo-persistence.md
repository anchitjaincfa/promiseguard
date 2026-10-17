# Demo persistence and audit integrity

PromiseGuard's interactive demo uses the shipped store and hook to persist acknowledge, resolve, reopen, and demo-clock actions in the browser. This is intentionally local demo state: it is not a compliance ledger, a server-side source of truth, or a substitute for authenticated audit storage.

## Data model

The value at `promiseguard:demo:audit` is a versioned envelope containing an append-only event array. Version 2 events contain:

- a stable event ID and one-based sequence;
- a timestamp and actor;
- one action: acknowledge, resolve, reopen, advance-clock, or tamper;
- the preceding event hash (the first event points to `null`);
- the event's own deterministic hash.

Replay produces the clock and per-scenario reviewer state. A resolve action records a human disposition. Reopen, acknowledge, simulated clock changes, and tamper-demo actions never erase that disposition. Only a later explicit resolve can replace it.

Version 1 logs are validated with their original chain before being upcast. The v1 `decision` field becomes the v2 `disposition` field, and a fresh v2 chain is prepared; the next append writes the migrated envelope. Unknown versions, actions, dispositions, or hash algorithms fail closed.

## Canonicalization and hashing

Objects are serialized as JSON with keys sorted by locale-independent UTF-16 code-unit order; array order is retained. Non-finite numbers and non-JSON values are rejected. This makes replay and hashes deterministic across supported browsers.

The chain uses **FNV-1a 64-bit**, labeled `fnv1a64-v1`. FNV is a fast deterministic checksum, **not a cryptographic hash or signature**. It detects corruption and casual edits when a hash is not recomputed. Anyone able to rewrite localStorage can recompute the entire chain, so the UI must never describe this as tamper-proof. Production audit integrity needs server-held identities, authorization, durable append semantics, a cryptographic construction such as HMAC-SHA-256 or signed Merkle roots, and protected key custody.

## Concurrency and notifications

Appending requires the caller's expected head. The store verifies the existing chain, compares the head, prepares the next event, then reads and compares the head once more immediately before writing. A mismatch throws `StaleAuditHeadError`; callers should refresh and ask the reviewer to retry.

`localStorage` does not expose a cross-tab compare-and-swap transaction. Two tabs can still race between the final read and write. BroadcastChannel and the browser `storage` event promptly invalidate other snapshots but do not make writes atomic. A production implementation should perform the append transaction on a server or in a single-writer worker/database.

## Browser and SSR behavior

`useDemoStore` supplies an immutable empty server snapshot, then subscribes to the browser store after hydration. Importing the hook or store during SSR does not touch `window`, `localStorage`, or `BroadcastChannel`.

The browser store uses:

- localStorage for the event envelope;
- BroadcastChannel when available for cross-context invalidation;
- the `storage` event as a second cross-tab notification path;
- an in-process subscriber set for same-tab updates;
- an in-memory fallback when browser storage is unavailable.

If a log is malformed or its chain does not verify, the snapshot exposes an error and does not replay partial state.

## Recovery and export

`exportLog()` returns the exact stored bytes, including a corrupt value, so it can be preserved for diagnosis. `reset()` deletes the local demo log and broadcasts invalidation. Passing an expected head to reset enables the same stale-head protection as append. Calling reset without a head is deliberately allowed as the recovery path for corrupt demo storage.

Reset is destructive and browser-local. Product UI should download/export first and clearly label the operation.

## Example

```ts
const snapshot = store.getSnapshot();

store.append(
  {
    type: "resolve",
    targetId: "S07",
    disposition: "accepted_substitution",
    note: "Reviewer accepted equivalent fulfillment",
  },
  {
    expectedHead: snapshot.head,
    actor: "reviewer@example.com",
  },
);
```

Tests cover deterministic replay, hash-tamper detection, v1 upcasting, stale-head conflicts, human-disposition preservation, corrupt-log recovery, and notifications.
