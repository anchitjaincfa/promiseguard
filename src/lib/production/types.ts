import type { DisplayStatus, Factors, IncidentType } from "../contracts";

export type TenantId = string;
export type Identifier = string;
export type IsoDateTime = string;

export interface RawEventRecord {
  organizationId: TenantId;
  id: Identifier;
  connectorId: Identifier;
  conversationId: Identifier | null;
  externalEventId: string;
  eventKind: string;
  occurredAt: IsoDateTime;
  receivedAt: IsoDateTime;
  payload: unknown;
  payloadSha256: string;
}

export interface PromiseRecord {
  organizationId: TenantId;
  id: Identifier;
  conversationId: Identifier;
  sourceEventId: Identifier;
  sourceMessageId: string;
  sourceSpan: string;
  action: string;
  dueAt: IsoDateTime | null;
  factors: Factors;
  displayStatus: DisplayStatus;
  createdAt: IsoDateTime;
}

export interface AuditEventInput {
  organizationId: TenantId;
  id: Identifier;
  actorType: "user" | "system" | "connector";
  actorId: string;
  action: string;
  aggregateType: string;
  aggregateId: Identifier;
  occurredAt: IsoDateTime;
  requestId?: string;
  details?: Readonly<Record<string, unknown>>;
}

export interface IncidentRecord {
  organizationId: TenantId;
  id: Identifier;
  promiseId: Identifier;
  evaluationId: Identifier;
  incidentType: IncidentType;
  severity: "critical" | "high" | "medium" | "low";
  amountMinor: string | null;
  currency: string | null;
  state: "open" | "acknowledged" | "closed";
  openedAt: IsoDateTime;
}
