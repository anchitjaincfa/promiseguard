import type {
  AppendRawEventInput,
  PromiseListOptions,
  PromiseRepository,
  SqlExecutor,
  SqlTransaction,
} from "./repository";
import type { AuditEventInput, PromiseRecord, RawEventRecord } from "./types";

interface RawEventRow {
  organization_id: string;
  id: string;
  connector_id: string;
  conversation_id: string | null;
  external_event_id: string;
  event_kind: string;
  occurred_at: string;
  received_at: string;
  payload: unknown;
  payload_sha256: string;
}

interface PromiseRow {
  organization_id: string;
  id: string;
  conversation_id: string;
  source_event_id: string;
  source_message_id: string;
  source_span: string;
  action: string;
  due_at: string | null;
  factors: PromiseRecord["factors"];
  display_status: PromiseRecord["displayStatus"];
  created_at: string;
}

export interface PostgresRepositoryConfig {
  enabled: boolean;
  databaseUrl?: string;
}

export function createPostgresPromiseRepository(
  config: PostgresRepositoryConfig,
  executor: SqlExecutor,
): PromiseRepository {
  if (!config.enabled) {
    throw new Error("Postgres repository is disabled");
  }
  if (!config.databaseUrl) {
    throw new Error("DATABASE_URL is required when Postgres is enabled");
  }
  return new PostgresPromiseRepository(executor);
}

export class PostgresPromiseRepository implements PromiseRepository {
  constructor(private readonly executor: SqlExecutor) {}

  appendRawEvent(input: AppendRawEventInput): Promise<RawEventRecord | null> {
    return this.inTenant(input.organizationId, async (transaction) => {
      const result = await transaction.query<RawEventRow>(
        `insert into promiseguard.raw_events (
          organization_id, id, connector_id, conversation_id, external_event_id,
          event_kind, occurred_at, payload, payload_sha256
        ) values ($1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9)
        on conflict (organization_id, connector_id, external_event_id) do nothing
        returning organization_id, id, connector_id, conversation_id,
          external_event_id, event_kind, occurred_at::text, received_at::text,
          payload, payload_sha256`,
        [
          input.organizationId,
          input.id,
          input.connectorId,
          input.conversationId,
          input.externalEventId,
          input.eventKind,
          input.occurredAt,
          JSON.stringify(input.payload),
          input.payloadSha256,
        ],
      );
      return result.rows[0] ? mapRawEvent(result.rows[0]) : null;
    });
  }

  appendAuditEvent(input: AuditEventInput): Promise<void> {
    return this.inTenant(input.organizationId, async (transaction) => {
      await transaction.query(
        `insert into promiseguard.audit_events (
          organization_id, id, actor_type, actor_id, action, aggregate_type,
          aggregate_id, occurred_at, request_id, details
        ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::jsonb)`,
        [
          input.organizationId,
          input.id,
          input.actorType,
          input.actorId,
          input.action,
          input.aggregateType,
          input.aggregateId,
          input.occurredAt,
          input.requestId ?? null,
          JSON.stringify(input.details ?? {}),
        ],
      );
    });
  }

  listPromises(
    organizationId: string,
    options: PromiseListOptions = {},
  ): Promise<readonly PromiseRecord[]> {
    const limit = Math.min(Math.max(options.limit ?? 100, 1), 500);
    return this.inTenant(organizationId, async (transaction) => {
      const values: unknown[] = [organizationId];
      const dueFilter = options.dueBefore
        ? `and p.due_at <= $${values.push(options.dueBefore)}`
        : "";
      values.push(limit);
      const result = await transaction.query<PromiseRow>(
        `select p.organization_id, p.id, p.conversation_id, p.source_event_id,
          p.source_message_id, p.source_span, p.action, p.due_at::text,
          p.lifecycle, p.extraction, p.assertion_kind, p.created_at::text,
          e.factors, e.display_status
        from promiseguard.promises p
        join lateral (
          select factors, display_status
          from promiseguard.evaluations
          where organization_id = p.organization_id and promise_id = p.id
          order by evaluated_at desc
          limit 1
        ) e on true
        where p.organization_id = $1 ${dueFilter}
        order by p.created_at desc
        limit $${values.length}`,
        values,
      );
      return result.rows.map(mapPromise);
    });
  }

  private inTenant<T>(
    organizationId: string,
    work: (transaction: SqlTransaction) => Promise<T>,
  ): Promise<T> {
    return this.executor.transaction(async (transaction) => {
      await transaction.query(
        "select set_config('app.organization_id', $1, true)",
        [organizationId],
      );
      return work(transaction);
    });
  }
}

function mapRawEvent(row: RawEventRow): RawEventRecord {
  return {
    organizationId: row.organization_id,
    id: row.id,
    connectorId: row.connector_id,
    conversationId: row.conversation_id,
    externalEventId: row.external_event_id,
    eventKind: row.event_kind,
    occurredAt: row.occurred_at,
    receivedAt: row.received_at,
    payload: row.payload,
    payloadSha256: row.payload_sha256,
  };
}

function mapPromise(row: PromiseRow): PromiseRecord {
  return {
    organizationId: row.organization_id,
    id: row.id,
    conversationId: row.conversation_id,
    sourceEventId: row.source_event_id,
    sourceMessageId: row.source_message_id,
    sourceSpan: row.source_span,
    action: row.action,
    dueAt: row.due_at,
    factors: row.factors,
    displayStatus: row.display_status,
    createdAt: row.created_at,
  };
}
