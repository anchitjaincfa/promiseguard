# PromiseGuard product plan

## Product thesis

PromiseGuard is an independent evidence layer for ecommerce support promises. It extracts an agent commitment, resolves the referenced commerce object, evaluates whether policy allowed it, allocates subsequent evidence, and presents a deterministic status with an auditable explanation.

The product should optimize for trustworthy operator decisions, not impressive-looking automation. Every surface must distinguish authored fixtures, computed output, deployed capability, and roadmap intent.

## Users and jobs

- Customer operations leaders: quantify promises owed, breaches, over-fulfillment, and policy exposure.
- Support QA managers: inspect exact source language and evidence before coaching or escalation.
- Frontline agents: understand an open obligation and the safest next action.
- Finance and risk teams: reconcile directional monetary exposure and detect unauthorized concessions.
- Developers and partners: submit versioned signed events and debug validation failures.
- Auditors: reconstruct why a verdict changed without mutable-history ambiguity.

## End-to-end workflow

1. Ingest a versioned, signed conversation event.
2. Preserve original message text, timestamps, provenance, and idempotency identity.
3. Extract candidate promises and completed-action claims with exact source spans.
4. Resolve customer, order, payment, fulfillment, discount, return, and subscription entities.
5. Evaluate authorization and policy as of promise issuance.
6. Track conditions, deadlines, feasibility, and evidence watermarks.
7. Allocate observed actions to obligations without double counting.
8. Derive a display status and incident type with deterministic precedence.
9. Route ambiguity and material risk to a human reviewer.
10. Notify authorized operators and retain an evidence-linked audit history.
11. Measure quality on synthetic specifications and independently labeled real-world holdouts.

## Product surfaces

### Operator console

- Portfolio metrics for owed value, excess value, open incidents, and tracked promises.
- Severity-sorted attention queue with filters, saved views, ownership, and bulk triage.
- Promise table with status, agent, action, deadline, amount, policy, and evidence freshness.
- Evidence drawer with exact transcript span, allocations, factor state, timeline, and change history.
- Incident workflow with assignee, disposition, remediation, notes, and resolution SLA.
- Store/timezone context and explicit freshness indicators.
- Read-only safety mode for audit-integrity or evaluator failures.

### Scenario laboratory

- Catalog of all 27 authored synthetic golden cases.
- Guided tour from source promise through evidence and verdict.
- Fixture provenance and corpus-version labeling.
- Policy and evaluator what-if runs that never rewrite historical output.
- Regression diff showing status, incident, money, and evidence-allocation changes.
- Shareable deep links for reviews and release evidence.

### Developer experience

- Contract-versioned signed-ingest documentation.
- HMAC example, timestamp replay window, idempotency behavior, and structured error responses.
- Schema reference, sample payloads, SDK examples, and webhook verification helpers.
- Sandbox credentials and a request inspector with secrets redacted.
- Replay tooling, delivery logs, rate-limit guidance, and compatibility policy.
- Honest 503 response while live ingestion is unconfigured.

### Evaluation and trust center

- Authored-synthetic report labeled with sample size and non-claims.
- Real-world holdout metrics only after independent labeling and sample documentation.
- Per-class precision/recall, confidence intervals, error slices, drift, and abstention rates.
- Dataset cards, annotation handbook, adjudication rate, and known blind spots.
- Latency, replay, idempotency, load, accessibility, and security results.
- Deployment-status matrix for simulated, built-not-deployed, beta, and generally available features.

### Integrations

- Conversation sources: Gorgias, Zendesk, email, chat, SMS, and social.
- Commerce evidence: Shopify orders/refunds/fulfillment/discounts/store credit.
- Specialist evidence: Loop Returns and Recharge subscriptions.
- Destinations: Slack, email, ticket comments, warehouse exports, and API/webhooks.
- Per-connector scopes, API version, last sync, health, backfill, lag, and disconnect controls.
- Integration states must use defined semantics rather than implied availability.

### Notifications

- Slack and email previews visibly labeled “not sent.”
- Severity routing, owners, quiet hours, digests, and escalation policies.
- Deduplication, idempotency, retry policy, delivery receipts, and dead-letter handling.
- PII minimization, recipient allowlists, unsubscribe/preferences, and audit linkage.
- Test-mode sends must be isolated and require explicit authorization.

## Core domain model

- Conversation event: version, event ID, organization, connector, conversation, timezone, occurrence time, messages, and optional hints.
- Promise: exact span, action type, assertion kind, issuer, target entity, condition, deadline, amount, currency, and provenance.
- Factor state: lifecycle, extraction, resolution, authorization, verifiability, match, timeliness, condition, assertion kind, and disposition.
- Evidence: immutable observed fact with occurrence time, observation time, source, retraction state, and integrity identity.
- Allocation: relationship between evidence and promise, including amount and whether evidence is surplus, substituted, or pre-existing.
- Incident: type, severity, owner, timestamps, disposition, and remediation.
- Evaluation: policy/evaluator version, inputs, output factors, explanation, and audit hash.

## Deterministic product semantics

- “Owed to customers” and “paid beyond promise” are separate directional totals.
- Completed claims can breach immediately when evidence is absent after the relevant watermark.
- Late observation does not make an on-time action late when occurrence time is trustworthy.
- Retracted evidence removes its allocation and may reopen an incident.
- A policy preview never changes historical authorization.
- Ambiguous resolution and declared blind spots abstain rather than invent certainty.
- Audit-integrity failure makes affected results read-only until repaired.
- Status precedence is centralized, versioned, and covered by fixtures.

## Architecture

### Initial architecture

- Next.js application for public trust pages, demo surfaces, and API handlers.
- Typed schemas at every event boundary.
- Pure evaluation engine isolated from network and persistence.
- Append-only event and evidence store with immutable raw payload retention.
- Queue-backed extraction/evaluation workers with idempotent consumers.
- Transactional outbox for notifications and downstream webhooks.
- Policy registry and evaluator-version registry.
- Read model optimized for operator search, filtering, and metrics.
- Object storage for large payloads and export artifacts.
- Observability with structured logs, traces, queue lag, evaluator errors, and connector freshness.

### Security and privacy

- Per-tenant isolation and scoped service identities.
- HMAC verification, timestamp freshness, key rotation, and replay protection.
- Encryption in transit and at rest; secret manager for connector credentials.
- Least-privilege OAuth scopes and explicit disconnect/revocation.
- PII classification, configurable retention, deletion workflows, and export controls.
- Immutable security/audit events and tamper-evident evaluation chains.
- Redaction in logs, developer tooling, and notification destinations.
- Threat modeling for prompt injection in transcripts and untrusted connector content.

## Delivery phases

### Phase 0 — specification demo

- 27 authored synthetic cases and typed deterministic evaluator.
- Operator demo, catalog, docs, evaluation detail, readiness matrix, and notification previews.
- Signed validator exists but live ingestion, persistence, connectors, and sending remain disabled.
- Exit: CI green; accessibility smoke review; every claim has provenance/readiness labeling.

### Phase 1 — private sandbox

- Tenant/auth foundation, durable event store, queue, idempotency, audit trail, and request inspector.
- Shopify plus one support-system connector with replay/backfill.
- Human review, ownership, disposition, and test-only notification delivery.
- Exit: end-to-end sandbox evidence, security review, recovery exercise, and no cross-tenant findings.

### Phase 2 — design partners

- Real-world annotation program and blinded holdout.
- Slack/email production delivery with authorization and preference controls.
- Connector health, lag, backfill, remediation workflows, and operator exports.
- Exit: agreed precision/recall thresholds by risk class; SLOs; runbooks; incident response.

### Phase 3 — general availability

- Additional support/returns/subscription connectors and public API/SDK.
- Multi-region resilience as justified, billing/entitlements, enterprise SSO/SCIM, and compliance package.
- Continuous drift monitoring, policy governance, evaluator rollback, and customer-facing status history.
- Exit: reliability/security/compliance gates, support staffing, and published limits.

## Quality strategy

- Unit tests for schema, precedence, lifecycle, money direction, time, allocation, and retraction.
- Property tests for invariants such as no double allocation and non-negative directional totals.
- Golden fixtures for all named edge cases.
- Contract tests for connector payloads and notification destinations.
- Replay/idempotency tests across API, queue, worker, and outbox.
- Accessibility automation plus keyboard/screen-reader manual review.
- Load and soak tests centered on queue lag and read-model freshness.
- Chaos exercises for duplicate, delayed, reordered, and retracted evidence.
- Independent real-world annotation with documented sampling, adjudication, and uncertainty.

## Operational metrics

- Ingest acceptance/rejection by contract version.
- Connector freshness, lag, error rate, and backfill progress.
- Extraction abstention and human-edit rate.
- Resolution ambiguity and blind-spot rate.
- Incident creation, acknowledgement, remediation, and reopening.
- Notification delivery, deduplication, retry, and dead-letter rate.
- Evaluation latency, evaluator error rate, version mix, and rollback activity.
- Directional customer-owed and excess-value exposure.
- Quality metrics by action type, channel, language, amount band, and policy class.

## Key risks and mitigations

- False certainty: explicit abstention states, evidence visibility, and conservative precedence.
- Incorrect entity resolution: candidates, confidence, human review, and reversible linking.
- Double counting: allocation ledger and invariant/property tests.
- Policy drift: immutable versioning and issue-time evaluation.
- Connector gaps: health/freshness indicators and declared not-verifiable states.
- Privacy leakage: minimization, redaction, destination controls, and retention.
- Alert fatigue: deduplication, routing, digests, severity tuning, and feedback loops.
- Synthetic overfitting: independently sampled real-world holdouts and frozen release sets.
- Tampering: append-only evidence, audit hashes, and read-only failure mode.
- Roadmap theater: public readiness semantics and no implied deployment.

## Product decisions still requiring evidence

- Minimum acceptable precision/recall per incident severity.
- When an unresolved promise should page, digest, or remain in queue.
- Amount thresholds and role-based authorization by merchant segment.
- Retention defaults for raw conversations and derived evidence.
- Language and channel coverage for initial design partners.
- Whether customers want remediation automation or evidence-only recommendations.
- Connector sequencing based on design-partner stack concentration.
