# Security model

## Trust boundaries

Untrusted inputs include support transcripts, Shopify response fields, tenant-supplied names, URLs, connector identifiers, and all browser input. Secrets include database credentials, Shopify tokens, OAuth material, signing keys, and notification provider credentials.

The browser must never receive production connector secrets or direct database credentials. Server-side callers authenticate first and derive `organization_id` from trusted identity claims; they must never accept the tenant id solely from a request body.

## Tenant isolation

Isolation is enforced twice:

- repository queries include the organization id; and
- forced PostgreSQL row-level security compares each row with the transaction-local `app.organization_id`.

Composite primary and foreign keys prevent relationships that cross organizations. The application role must be a non-owner without `BYPASSRLS`; otherwise forced RLS assumptions may be invalidated by elevated operational access. Administrative migrations should use a separate, tightly controlled role.

Connection pools must use transactions and `set_config(..., true)`. Session-level tenant settings are prohibited because pooled connections can be reused. Failure to set a tenant yields no policy match rather than broad access.

## Integrity and auditability

Raw source events and audit events are immutable through database triggers. Connector redelivery is deduplicated within its tenant and connector. Audit records capture actor, action, aggregate, timestamp, and optional request id. Audit details must contain identifiers and safe metadata, not secrets or unnecessary customer content.

The migration is transactional. Backups and point-in-time recovery remain deployment responsibilities. A production runbook should cover restoration, reconciliation from source systems, and verification of the append-only trail.

## Shopify

The adapter validates the shop hostname to prevent arbitrary-host token forwarding, uses HTTPS, pins Admin API version `2026-10`, caps pagination, and times out requests. It performs a GraphQL query only; no mutation is present.

Use a different encrypted token per tenant and least-privilege read scopes. Encrypt tokens with a managed key service, rotate them, redact request headers, and revoke them on uninstall. Live enablement also requires Shopify OAuth state and callback validation, webhook HMAC verification where webhooks are introduced, and API-version upgrade testing.

## Injection and rendering

Postgres values are parameterized. Table and column names are static. JSON is serialized before being cast to `jsonb`.

Notification previews escape HTML and Slack control characters, and dashboard links must use HTTPS. Provider delivery implementations must preserve those boundaries and should avoid interpolating user content into templates with unsafe rendering enabled.

## Data minimization and lifecycle

Store the smallest source payload required for evidence and dispute resolution. Define retention separately for raw events, derived promises, incident records, and audits. Customer deletion requests need a legally reviewed process because append-only audit requirements can conflict with erasure requirements; pseudonymization may be appropriate.

Do not emit transcripts, order identifiers, tenant identifiers, tokens, or email addresses into logs, traces, metric labels, or error tracking. Use opaque request ids for correlation.

## Abuse and availability

Workers should bound page counts, response sizes, retries, execution time, and per-tenant concurrency. Scheduler implementations should use leases and idempotency so crashes produce retries rather than duplicate business records. Rate-limit ingestion and outbound delivery, and dead-letter permanently failing work for operator review.

## Verification required before production

The checked-in tests use fakes and fixtures. They do not prove a live deployment secure. Before production, add integration tests against the supported Postgres version for RLS, tenant-key foreign keys, append-only triggers, concurrent idempotency, and rollback behavior. Also test Shopify authorization failures, throttling, pagination, malformed payloads, and token revocation.

Complete threat modeling, dependency and secret scanning, access reviews, backup restoration, monitoring, alerting, incident response, and penetration testing before claiming production readiness.
