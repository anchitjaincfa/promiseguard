import type {
  AuditEventInput,
  PromiseRecord,
  RawEventRecord,
  TenantId,
} from "./types";

export interface AppendRawEventInput {
  organizationId: TenantId;
  id: string;
  connectorId: string;
  conversationId: string | null;
  externalEventId: string;
  eventKind: string;
  occurredAt: string;
  payload: unknown;
  payloadSha256: string;
}

export interface PromiseListOptions {
  limit?: number;
  dueBefore?: string;
}

export interface PromiseRepository {
  appendRawEvent(input: AppendRawEventInput): Promise<RawEventRecord | null>;
  appendAuditEvent(input: AuditEventInput): Promise<void>;
  listPromises(
    organizationId: TenantId,
    options?: PromiseListOptions,
  ): Promise<readonly PromiseRecord[]>;
}

export interface SqlResult<Row> {
  readonly rows: readonly Row[];
}

export interface SqlTransaction {
  query<Row>(
    text: string,
    values?: readonly unknown[],
  ): Promise<SqlResult<Row>>;
}

export interface SqlExecutor {
  transaction<T>(work: (transaction: SqlTransaction) => Promise<T>): Promise<T>;
}
