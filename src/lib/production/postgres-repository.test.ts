import { describe, expect, it } from "vitest";
import {
  createPostgresPromiseRepository,
  PostgresPromiseRepository,
} from "./postgres-repository";
import type { SqlExecutor, SqlTransaction } from "./repository";

class RecordingExecutor implements SqlExecutor, SqlTransaction {
  readonly calls: Array<{ text: string; values: readonly unknown[] }> = [];

  async transaction<T>(
    work: (transaction: SqlTransaction) => Promise<T>,
  ): Promise<T> {
    return work(this);
  }

  async query<Row>(
    text: string,
    values: readonly unknown[] = [],
  ): Promise<{ rows: readonly Row[] }> {
    this.calls.push({ text, values });
    return { rows: [] };
  }
}

describe("PostgresPromiseRepository", () => {
  it("sets transaction-local tenant context before every query", async () => {
    const executor = new RecordingExecutor();
    const repository = new PostgresPromiseRepository(executor);

    await repository.listPromises("tenant-a", { limit: 10 });

    expect(executor.calls[0]).toEqual({
      text: "select set_config('app.organization_id', $1, true)",
      values: ["tenant-a"],
    });
    expect(executor.calls[1]?.text).toContain("where p.organization_id = $1");
    expect(executor.calls[1]?.values).toEqual(["tenant-a", 10]);
  });

  it("is disabled unless explicitly configured", () => {
    const executor = new RecordingExecutor();

    expect(() =>
      createPostgresPromiseRepository(
        { enabled: false, databaseUrl: "postgres://example" },
        executor,
      ),
    ).toThrow("disabled");
    expect(() =>
      createPostgresPromiseRepository({ enabled: true }, executor),
    ).toThrow("DATABASE_URL");
  });

  it("uses the tenant and connector idempotency boundary for raw events", async () => {
    const executor = new RecordingExecutor();
    const repository = new PostgresPromiseRepository(executor);

    await repository.appendRawEvent({
      organizationId: "tenant-a",
      id: "event-a",
      connectorId: "connector-a",
      conversationId: null,
      externalEventId: "shopify-order-1",
      eventKind: "shopify.order",
      occurredAt: "2026-10-16T00:00:00.000Z",
      payload: { id: "gid://shopify/Order/1" },
      payloadSha256: "a".repeat(64),
    });

    expect(executor.calls[1]?.text).toContain(
      "on conflict (organization_id, connector_id, external_event_id) do nothing",
    );
    expect(executor.calls[1]?.values[0]).toBe("tenant-a");
  });
});
