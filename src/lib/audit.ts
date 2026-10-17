export const AUDIT_SCHEMA_VERSION = 2 as const;
export const HASH_ALGORITHM = "fnv1a64-v1" as const;
export const GENESIS_HASH: null = null;

export type HumanDisposition =
  | "false_positive_extraction"
  | "accepted_substitution"
  | "decline_and_correct"
  | "accepted_risk"
  | "late_remediation"
  | "backdated_evidence";

export type AuditAction =
  | { type: "acknowledge"; targetId: string; note?: string }
  | { type: "resolve"; targetId: string; disposition: HumanDisposition; note?: string }
  | { type: "reopen"; targetId: string; note?: string }
  | { type: "advance-clock"; to: string }
  | { type: "tamper"; targetId?: string; reason: string };

export interface AuditEvent {
  schemaVersion: typeof AUDIT_SCHEMA_VERSION;
  id: string;
  sequence: number;
  recordedAt: string;
  actor: string;
  action: AuditAction;
  previousHash: string | null;
  hash: string;
}

export interface LegacyAuditEvent {
  schemaVersion: 1;
  id: string;
  sequence: number;
  recordedAt: string;
  actor: string;
  action:
    | Exclude<AuditAction, { type: "resolve" }>
    | { type: "resolve"; targetId: string; decision: HumanDisposition; note?: string };
  previousHash: string | null;
  hash: string;
}

export interface AuditEnvelope {
  schemaVersion: typeof AUDIT_SCHEMA_VERSION;
  hashAlgorithm: typeof HASH_ALGORITHM;
  events: AuditEvent[];
}

export interface LegacyAuditEnvelope {
  schemaVersion: 1;
  hashAlgorithm: typeof HASH_ALGORITHM;
  events: LegacyAuditEvent[];
}

export interface TargetAuditState {
  acknowledged: boolean;
  resolved: boolean;
  humanDisposition: HumanDisposition | null;
  lastActor: string | null;
  notes: string[];
  tamperReasons: string[];
}

export interface DemoState {
  clock: string | null;
  targets: Record<string, TargetAuditState>;
  globalTamperReasons: string[];
}

export class AuditIntegrityError extends Error {
  constructor(
    message: string,
    readonly sequence?: number,
  ) {
    super(message);
    this.name = "AuditIntegrityError";
  }
}

export class StaleAuditHeadError extends Error {
  constructor(
    readonly expected: string | null,
    readonly actual: string | null,
  ) {
    super(`Audit head changed: expected ${expected ?? "genesis"}, received ${actual ?? "genesis"}`);
    this.name = "StaleAuditHeadError";
  }
}

/**
 * Canonical JSON with lexicographically sorted object keys.
 * Undefined values and non-JSON values are rejected rather than silently changed.
 */
export function canonicalSerialize(value: unknown): string {
  if (value === null) return "null";
  if (typeof value === "string" || typeof value === "boolean") return JSON.stringify(value);
  if (typeof value === "number") {
    if (!Number.isFinite(value)) throw new TypeError("Canonical JSON requires finite numbers");
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) return `[${value.map(canonicalSerialize).join(",")}]`;
  if (typeof value === "object") {
    const prototype = Object.getPrototypeOf(value);
    if (prototype !== Object.prototype && prototype !== null) {
      throw new TypeError("Canonical JSON only accepts plain objects");
    }
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, item]) => item !== undefined)
      .sort(([left], [right]) => left.localeCompare(right));
    return `{${entries
      .map(([key, item]) => `${JSON.stringify(key)}:${canonicalSerialize(item)}`)
      .join(",")}}`;
  }
  throw new TypeError(`Canonical JSON cannot encode ${typeof value}`);
}

/**
 * FNV-1a 64-bit is a deterministic checksum, not a cryptographic signature.
 * It detects accidental/demo tampering but must not be used against a malicious
 * party who can rewrite localStorage and recompute the chain.
 */
export function hashCanonical(value: unknown): string {
  const bytes = new TextEncoder().encode(canonicalSerialize(value));
  let hash = 0xcbf29ce484222325n;
  for (const byte of bytes) {
    hash ^= BigInt(byte);
    hash = BigInt.asUintN(64, hash * 0x100000001b3n);
  }
  return `${HASH_ALGORITHM}:${hash.toString(16).padStart(16, "0")}`;
}

export function unsignedEvent(event: AuditEvent): Omit<AuditEvent, "hash">;
export function unsignedEvent(event: LegacyAuditEvent): Omit<LegacyAuditEvent, "hash">;
export function unsignedEvent(event: AuditEvent | LegacyAuditEvent) {
  const { hash: _hash, ...unsigned } = event;
  return unsigned;
}

export function computeEventHash(event: Omit<AuditEvent, "hash"> | Omit<LegacyAuditEvent, "hash">): string {
  return hashCanonical(event);
}

export function auditHead(events: readonly AuditEvent[]): string | null {
  return events.at(-1)?.hash ?? GENESIS_HASH;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function requireString(value: unknown, label: string): string {
  if (typeof value !== "string" || value.length === 0) {
    throw new AuditIntegrityError(`${label} must be a non-empty string`);
  }
  return value;
}

function requireOptionalString(value: unknown, label: string): string | undefined {
  if (value === undefined) return undefined;
  return requireString(value, label);
}

function requireSequence(value: unknown): number {
  if (!Number.isSafeInteger(value) || (value as number) < 1) {
    throw new AuditIntegrityError("Event sequence must be a positive safe integer");
  }
  return value as number;
}

const dispositions = new Set<HumanDisposition>([
  "false_positive_extraction",
  "accepted_substitution",
  "decline_and_correct",
  "accepted_risk",
  "late_remediation",
  "backdated_evidence",
]);

function requireDisposition(value: unknown): HumanDisposition {
  if (typeof value !== "string" || !dispositions.has(value as HumanDisposition)) {
    throw new AuditIntegrityError("Unknown human disposition");
  }
  return value as HumanDisposition;
}

function requireIsoDate(value: unknown, label: string): string {
  const text = requireString(value, label);
  if (!Number.isFinite(Date.parse(text))) throw new AuditIntegrityError(`${label} must be an ISO-compatible timestamp`);
  return text;
}

function parseAction(value: unknown, legacy: boolean): AuditAction | LegacyAuditEvent["action"] {
  if (!isRecord(value)) throw new AuditIntegrityError("Event action must be an object");
  const type = requireString(value.type, "Action type");
  if (type === "advance-clock") return { type, to: requireIsoDate(value.to, "Clock target") };
  if (type === "tamper") {
    const targetId = requireOptionalString(value.targetId, "Tamper target");
    return { type, ...(targetId ? { targetId } : {}), reason: requireString(value.reason, "Tamper reason") };
  }
  if (type === "acknowledge" || type === "reopen") {
    const note = requireOptionalString(value.note, "Action note");
    return { type, targetId: requireString(value.targetId, "Action target"), ...(note ? { note } : {}) };
  }
  if (type === "resolve") {
    const note = requireOptionalString(value.note, "Action note");
    const base = { type, targetId: requireString(value.targetId, "Action target"), ...(note ? { note } : {}) };
    if (legacy) return { ...base, decision: requireDisposition(value.decision) };
    return { ...base, disposition: requireDisposition(value.disposition) };
  }
  throw new AuditIntegrityError(`Unknown audit action: ${type}`);
}

function parseEvent(value: unknown, legacy: true): LegacyAuditEvent;
function parseEvent(value: unknown, legacy: false): AuditEvent;
function parseEvent(value: unknown, legacy: boolean): AuditEvent | LegacyAuditEvent {
  if (!isRecord(value)) throw new AuditIntegrityError("Audit event must be an object");
  const schemaVersion = legacy ? 1 : AUDIT_SCHEMA_VERSION;
  if (value.schemaVersion !== schemaVersion) throw new AuditIntegrityError(`Expected event schema v${schemaVersion}`);
  const previousHash = value.previousHash === null ? null : requireString(value.previousHash, "Previous hash");
  return {
    schemaVersion,
    id: requireString(value.id, "Event id"),
    sequence: requireSequence(value.sequence),
    recordedAt: requireIsoDate(value.recordedAt, "Recorded timestamp"),
    actor: requireString(value.actor, "Actor"),
    action: parseAction(value.action, legacy) as never,
    previousHash,
    hash: requireString(value.hash, "Event hash"),
  } as AuditEvent | LegacyAuditEvent;
}

function verifyChain<T extends AuditEvent | LegacyAuditEvent>(events: readonly T[]): void {
  let previousHash: string | null = GENESIS_HASH;
  const ids = new Set<string>();
  events.forEach((event, index) => {
    const sequence = index + 1;
    if (event.sequence !== sequence) throw new AuditIntegrityError(`Expected sequence ${sequence}`, event.sequence);
    if (ids.has(event.id)) throw new AuditIntegrityError(`Duplicate event id ${event.id}`, event.sequence);
    ids.add(event.id);
    if (event.previousHash !== previousHash) {
      throw new AuditIntegrityError(`Broken previous-hash link at sequence ${sequence}`, sequence);
    }
    const expected = computeEventHash(unsignedEvent(event) as Omit<AuditEvent, "hash">);
    if (event.hash !== expected) throw new AuditIntegrityError(`Hash mismatch at sequence ${sequence}`, sequence);
    previousHash = event.hash;
  });
}

export function verifyAuditEvents(events: readonly AuditEvent[]): void {
  verifyChain(events);
}

function upcastLegacy(events: readonly LegacyAuditEvent[]): AuditEvent[] {
  let previousHash: string | null = GENESIS_HASH;
  return events.map((event) => {
    const action: AuditAction =
      event.action.type === "resolve"
        ? {
            type: "resolve",
            targetId: event.action.targetId,
            disposition: event.action.decision,
            ...(event.action.note ? { note: event.action.note } : {}),
          }
        : event.action;
    const unsigned: Omit<AuditEvent, "hash"> = {
      schemaVersion: AUDIT_SCHEMA_VERSION,
      id: event.id,
      sequence: event.sequence,
      recordedAt: event.recordedAt,
      actor: event.actor,
      action,
      previousHash,
    };
    const upgraded = { ...unsigned, hash: computeEventHash(unsigned) };
    previousHash = upgraded.hash;
    return upgraded;
  });
}

export function decodeAuditLog(raw: string): { envelope: AuditEnvelope; migrated: boolean } {
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    throw new AuditIntegrityError("Audit log is not valid JSON");
  }
  if (!isRecord(value)) throw new AuditIntegrityError("Audit envelope must be an object");
  if (value.hashAlgorithm !== HASH_ALGORITHM) throw new AuditIntegrityError("Unsupported hash algorithm");
  if (!Array.isArray(value.events)) throw new AuditIntegrityError("Audit envelope events must be an array");

  if (value.schemaVersion === AUDIT_SCHEMA_VERSION) {
    const events = value.events.map((event) => parseEvent(event, false));
    verifyChain(events);
    return { envelope: { schemaVersion: AUDIT_SCHEMA_VERSION, hashAlgorithm: HASH_ALGORITHM, events }, migrated: false };
  }
  if (value.schemaVersion === 1) {
    const legacy = value.events.map((event) => parseEvent(event, true));
    verifyChain(legacy);
    return {
      envelope: { schemaVersion: AUDIT_SCHEMA_VERSION, hashAlgorithm: HASH_ALGORITHM, events: upcastLegacy(legacy) },
      migrated: true,
    };
  }
  throw new AuditIntegrityError("Unsupported audit schema version");
}

export function encodeAuditLog(events: readonly AuditEvent[]): string {
  verifyAuditEvents(events);
  return canonicalSerialize({
    schemaVersion: AUDIT_SCHEMA_VERSION,
    hashAlgorithm: HASH_ALGORITHM,
    events,
  } satisfies AuditEnvelope);
}

export interface NewAuditEvent {
  id: string;
  recordedAt: string;
  actor: string;
  action: AuditAction;
}

export function appendAuditEvent(
  events: readonly AuditEvent[],
  event: NewAuditEvent,
  expectedHead: string | null,
): AuditEvent[] {
  verifyAuditEvents(events);
  const actual = auditHead(events);
  if (actual !== expectedHead) throw new StaleAuditHeadError(expectedHead, actual);
  const unsigned: Omit<AuditEvent, "hash"> = {
    schemaVersion: AUDIT_SCHEMA_VERSION,
    id: requireString(event.id, "Event id"),
    sequence: events.length + 1,
    recordedAt: requireIsoDate(event.recordedAt, "Recorded timestamp"),
    actor: requireString(event.actor, "Actor"),
    action: parseAction(event.action, false) as AuditAction,
    previousHash: actual,
  };
  return [...events, { ...unsigned, hash: computeEventHash(unsigned) }];
}

export function initialDemoState(): DemoState {
  return { clock: null, targets: {}, globalTamperReasons: [] };
}

function initialTarget(): TargetAuditState {
  return {
    acknowledged: false,
    resolved: false,
    humanDisposition: null,
    lastActor: null,
    notes: [],
    tamperReasons: [],
  };
}

function updateTarget(
  state: DemoState,
  targetId: string,
  update: (target: TargetAuditState) => TargetAuditState,
): DemoState {
  return {
    ...state,
    targets: {
      ...state.targets,
      [targetId]: update(state.targets[targetId] ?? initialTarget()),
    },
  };
}

function addNote(notes: readonly string[], note?: string): string[] {
  return note ? [...notes, note] : [...notes];
}

export function reduceAuditEvent(state: DemoState, event: AuditEvent): DemoState {
  const { action } = event;
  if (action.type === "advance-clock") return { ...state, clock: action.to };
  if (action.type === "tamper") {
    if (!action.targetId) return { ...state, globalTamperReasons: [...state.globalTamperReasons, action.reason] };
    return updateTarget(state, action.targetId, (target) => ({
      ...target,
      lastActor: event.actor,
      tamperReasons: [...target.tamperReasons, action.reason],
    }));
  }
  return updateTarget(state, action.targetId, (target) => {
    if (action.type === "acknowledge") {
      return { ...target, acknowledged: true, lastActor: event.actor, notes: addNote(target.notes, action.note) };
    }
    if (action.type === "resolve") {
      return {
        ...target,
        acknowledged: true,
        resolved: true,
        humanDisposition: action.disposition,
        lastActor: event.actor,
        notes: addNote(target.notes, action.note),
      };
    }
    return {
      ...target,
      resolved: false,
      lastActor: event.actor,
      notes: addNote(target.notes, action.note),
      // Reopening changes workflow state, but deliberately preserves the human's disposition.
      humanDisposition: target.humanDisposition,
    };
  });
}

export function replayAuditEvents(events: readonly AuditEvent[]): DemoState {
  verifyAuditEvents(events);
  return events.reduce(reduceAuditEvent, initialDemoState());
}
