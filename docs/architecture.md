# Production architecture

## Status

The production-shaped boundaries in this repository are implemented and tested behind explicit configuration gates. No live Shopify shop, Postgres database, scheduler, email provider, or Slack workspace is connected by default. The browser demo remains fixture-backed.

## System boundaries

PromiseGuard separates source ingestion, immutable storage, deterministic evaluation, and outbound notification previews.

1. A connector receives support or commerce records and writes an immutable raw event.
2. Extraction produces a promise with an exact source span and normalized target.
3. A read-only commerce adapter observes fulfillment evidence.
4. The rules engine evaluates the promise and evidence into factors and a display status.
5. Incidents persist the actionable result.
6. Notification builders produce Slack and email previews. Delivery belongs to a separately authorized provider adapter.
7. Every privileged or business-significant mutation appends an audit event.

The production TypeScript surface is under `src/lib/production`. It depends on ports rather than a specific Postgres driver, queue, or notification vendor so infrastructure choices remain replaceable.

## Storage model

The migration in `supabase/migrations` creates the `promiseguard` schema. Tenant-owned tables use `(organization_id, id)` primary keys, and relationships use composite foreign keys. This makes an accidental cross-tenant reference fail at the database boundary.

`raw_events` and `audit_events` are append-only. Database triggers reject updates and deletes. Duplicate connector deliveries are idempotent on organization, connector, and external event id. Corrections must be represented as subsequent events.

Row-level security is enabled and forced on every table. Each transaction must call:

```sql
select set_config('app.organization_id', '<tenant uuid>', true);
```

The repository implementation does this before tenant data access. Production connection roles must not own the tables and must not have `BYPASSRLS`.

## Repository

`PromiseRepository` is the application port. `PostgresPromiseRepository` supplies parameterized SQL using an injected transaction executor, allowing a deployment to use its chosen maintained Postgres driver without adding one to the current demo bundle.

Construction is gated by both `enabled: true` and a non-empty database URL. A caller remains responsible for creating a TLS-verified pool and implementing the small `SqlExecutor` interface. The database URL is checked as deployment configuration but is never retained or logged by the repository.

## Shopify evidence adapter

`ShopifyReadOnlyAdapter` only executes an Admin GraphQL query. Its endpoint is pinned to API version `2026-10`, the shop must be a bare `*.myshopify.com` hostname, requests time out after 15 seconds, and pagination is bounded. The mapper emits normalized refund and fulfillment evidence.

A deployment must provide a least-privilege offline Admin API token with only the read scopes required by the final approved query. The current code has fixture tests; it has not been exercised against a live tenant. Webhook signature verification and OAuth installation are intentionally outside this read-only polling adapter.

## Scheduling

`PromiseScanScheduler` defines enqueue, lease, completion, and retry semantics. Queue persistence and worker deployment are not selected here. Implementations should provide at-least-once delivery, bounded exponential backoff, dead-letter handling, tenant-aware concurrency, and idempotent raw event writes.

## Notifications

Slack and email builders create previews only. They escape untrusted content and require HTTPS dashboard links. They do not send messages or contain provider credentials. A delivery adapter should record provider message ids, retry transient failures, and append an audit event without placing customer message bodies or secrets in logs.

## Operational flow

A production request should:

1. authenticate the caller and resolve its organization;
2. begin a database transaction;
3. set the local tenant context;
4. perform repository operations;
5. append an audit event when appropriate;
6. commit or roll back atomically.

Workers follow the same tenant-scoped transaction rule. Metrics should use low-cardinality labels and must not include organization ids, customer ids, message text, access tokens, or order ids.

## Deployment gates

Before enabling a tenant:

- apply and verify the migration in a non-production database;
- create a non-owner application role without `BYPASSRLS`;
- test cross-tenant denial and append-only triggers against real Postgres;
- provision secrets in the hosting platform, never in repository variables exposed to the browser;
- complete Shopify app review and validate scopes;
- implement the scheduler and notification delivery ports;
- configure backups, point-in-time recovery, retention, and deletion workflows;
- run reconciliation and incident response exercises;
- document data residency and subprocessors.

CI currently type-checks, runs unit/fixture tests, and builds the application. It does not provision Postgres or call Shopify.
