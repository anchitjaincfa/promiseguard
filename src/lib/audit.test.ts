import { describe, expect, it } from "vitest";
import {
  appendAuditEvent,
  auditHead,
  canonicalSerialize,
  computeEventHash,
  decodeAuditLog,
  encodeAuditLog,
  HASH_ALGORITHM,
  hashCanonical,
  replayAuditEvents,
  type AuditAction,
  type AuditEvent,
  type LegacyAuditEnvelope,
  type LegacyAuditEvent,
} from "./audit";

function build(actions: readonly AuditAction[]): AuditEvent[] {
  let events: AuditEvent[] = [];
  actions.forEach((action, index) => {
    events = appendAuditEvent(
      events,
      {
        id: `event-${index + 1}`,
        recordedAt: `2026-10-${String(index + 1).padStart(2, "0")}T12:00:00.000Z`,
        actor: "reviewer@example.com",
        action,
      },
      auditHead(events),
    );
  });
  return events;
}

describe("audit log", () => {
  it("pins canonical key order and the checksum", () => {
    const value = { type: "advance-clock", to: "x" };
    expect(canonicalSerialize(value)).toBe('{"to":"x","type":"advance-clock"}');
    expect(hashCanonical(value)).toBe("fnv1a64-v1:33bc01db5102b713");
  });

  it("replays deterministically independent of object key insertion order", () => {
    const actions: AuditAction[] = [
      { type: "acknowledge", targetId: "S01", note: "Taking ownership" },
      { type: "resolve", targetId: "S01", disposition: "accepted_risk" },
      { type: "advance-clock", to: "2026-11-01T00:00:00.000Z" },
    ];
    const first = build(actions);
    const second = build(
      actions.map((action) => JSON.parse(canonicalSerialize(action)) as AuditAction),
    );

    expect(encodeAuditLog(first)).toBe(encodeAuditLog(second));
    expect(replayAuditEvents(first)).toEqual(replayAuditEvents(second));
  });

  it("detects action tampering through the hash chain", () => {
    const encoded = encodeAuditLog(build([{ type: "acknowledge", targetId: "S02" }]));
    const changed = JSON.parse(encoded) as { events: Array<{ action: { targetId: string } }> };
    changed.events[0].action.targetId = "S99";

    expect(() => decodeAuditLog(JSON.stringify(changed))).toThrow(/Hash mismatch/);
  });

  it("validates and upcasts a v1 resolve decision", () => {
    const unsigned: Omit<LegacyAuditEvent, "hash"> = {
      schemaVersion: 1,
      id: "legacy-1",
      sequence: 1,
      recordedAt: "2026-09-01T00:00:00.000Z",
      actor: "legacy-reviewer",
      action: {
        type: "resolve",
        targetId: "S03",
        decision: "decline_and_correct",
        note: "Migrated note",
      },
      previousHash: null,
    };
    const legacyEvent: LegacyAuditEvent = { ...unsigned, hash: computeEventHash(unsigned) };
    const envelope: LegacyAuditEnvelope = {
      schemaVersion: 1,
      hashAlgorithm: HASH_ALGORITHM,
      events: [legacyEvent],
    };

    const decoded = decodeAuditLog(canonicalSerialize(envelope));
    expect(decoded.migrated).toBe(true);
    expect(decoded.envelope.events[0].schemaVersion).toBe(2);
    expect(decoded.envelope.events[0].action).toEqual({
      type: "resolve",
      targetId: "S03",
      disposition: "decline_and_correct",
      note: "Migrated note",
    });
    expect(replayAuditEvents(decoded.envelope.events).targets.S03.humanDisposition).toBe(
      "decline_and_correct",
    );
  });

  it("preserves a human disposition through clock, acknowledge, tamper, and reopen events", () => {
    const events = build([
      { type: "resolve", targetId: "S04", disposition: "false_positive_extraction" },
      { type: "advance-clock", to: "2027-01-01T00:00:00.000Z" },
      { type: "acknowledge", targetId: "S04" },
      { type: "tamper", targetId: "S04", reason: "Demo mutation requested" },
      { type: "reopen", targetId: "S04", note: "Check again" },
    ]);

    const state = replayAuditEvents(events);
    expect(state.targets.S04.resolved).toBe(false);
    expect(state.targets.S04.humanDisposition).toBe("false_positive_extraction");
    expect(state.targets.S04.tamperReasons).toEqual(["Demo mutation requested"]);
  });

  it("replays target ids that collide with object prototype keys", () => {
    const state = replayAuditEvents(
      build([{ type: "resolve", targetId: "__proto__", disposition: "accepted_risk" }]),
    );
    expect(state.targets.__proto__.humanDisposition).toBe("accepted_risk");
  });
});
