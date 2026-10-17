# PromiseGuard acceptance criteria

## Release scope

These criteria cover the specification demo and the additional product surfaces. They do not authorize or imply production ingestion, storage, third-party connectors, or message delivery.

## Global truthfulness

- [ ] Every synthetic fixture surface says “authored synthetic” or equivalent and includes the sample size where a result is summarized.
- [ ] No fixture result is described as production accuracy, precision, recall, or customer performance.
- [ ] Simulated, planned, and built-not-deployed states have distinct visible labels.
- [ ] Any notification mockup visibly says “preview” and “not sent.”
- [ ] The signed validator states that success validates only and returns `stored: false`.
- [ ] An unconfigured validator returns an honest 503 response.

## Scenario catalog

- [ ] `/demo/scenarios` renders all 27 scenario IDs exactly once.
- [ ] Each card includes title, summary, expected display status, action, severity, source span, evidence count, and provenance.
- [ ] The page provides a four-step guided tour from source promise to operator action.
- [ ] The interactive demo is linked as the place to inspect full evidence.
- [ ] Content remains readable at 320 CSS pixels without horizontal page scrolling.

## Signed-ingest docs

- [ ] `/demo/docs` identifies contract version `2026-10-01`.
- [ ] Documentation names the endpoint, content type, timestamp header, signature header, replay window, and HMAC input format.
- [ ] A curl example includes a schema-valid body and signature construction.
- [ ] Responses 200, 401, 422, and 503 are documented.
- [ ] The 503 state explicitly says live ingestion is disabled.
- [ ] The page never implies persistence, queueing, or connector deployment.

## Evaluation detail

- [ ] `/demo/eval` visibly says “authored synthetic” and `n=27`.
- [ ] The report separates supported contract-level conclusions from unsupported production claims.
- [ ] Coverage includes matching, timing, lifecycle, authorization, verifiability, assertion type, conditions, evidence changes, money direction, and human judgment.
- [ ] A promotion gate lists real-world holdout, statistical, error-slice, load, accessibility, replay, and end-to-end delivery evidence.
- [ ] Metrics are derived from or consistent with the authored scenario corpus.

## Integration matrix

- [ ] `/demo/integrations` includes the exact states Simulated, Planned, and Built—not deployed.
- [ ] Every row has integration, status, API version, and scope.
- [ ] The fixture loader is Simulated.
- [ ] The signed validator is Built—not deployed and states it does not store.
- [ ] Third-party commerce/support connectors are Planned.
- [ ] Slack and email delivery are Simulated.
- [ ] The current signed envelope version is visible.

## Notification previews

- [ ] `/demo/notifications` provides both Slack and email previews.
- [ ] Each preview independently and visibly says it was not sent.
- [ ] The page states no Slack or email delivery service is connected.
- [ ] Placeholder recipients and actions cannot be mistaken for live controls.
- [ ] The source scenario is an authored synthetic fixture.
- [ ] Required pre-delivery controls include authorization, allowlists, deduplication, routing, PII protection, preferences, retries, and audit linkage.

## Accessibility and interaction

- [ ] Pages use one `h1`, ordered heading levels, landmark elements, and labeled navigation.
- [ ] Information conveyed by color also has a text label.
- [ ] Text and controls meet WCAG AA contrast targets.
- [ ] Links have visible focus indicators through the existing design system/browser defaults.
- [ ] Tables/matrices remain usable with keyboard and screen-reader navigation.
- [ ] Motion is not required to understand any content.

## Engineering

- [ ] No new runtime dependency is introduced.
- [ ] TypeScript completes with no errors.
- [ ] Existing unit tests remain green.
- [ ] Production build succeeds.
- [ ] CI runs typecheck, tests, and build for the feature branch.
- [ ] New pages import the existing typed scenario corpus rather than duplicating scenario records.
- [ ] Existing engine, contracts, scenarios, layout, home, demo page, and global stylesheet remain unchanged.

## Security and operations before live use

- [ ] Durable idempotency and replay protection exist beyond in-process validation.
- [ ] Secrets are stored and rotated through an approved secret manager.
- [ ] Tenant isolation and least-privilege connector scopes are tested.
- [ ] Raw payload, log, export, and notification redaction is verified.
- [ ] Retention, deletion, and access/export workflows are implemented.
- [ ] Connector health, lag, retries, dead-letter behavior, and alerting are observable.
- [ ] Notification outbox prevents duplicate or lost sends.
- [ ] Incident-response, rollback, and recovery runbooks are exercised.
- [ ] Real-world quality gates are approved by product, risk, and operations owners.

## Definition of done for this branch

- [ ] Only owned route files under `src/app/demo/scenarios/**`, `src/app/demo/docs/**`, `src/app/demo/eval/**`, `src/app/demo/integrations/**`, `src/app/demo/notifications/**`, plus these two docs, are changed.
- [ ] The branch commit is available in the private GitHub repository.
- [ ] GitHub Actions CI completes successfully.
- [ ] A read-only Claude review reports no blocking issue, or every blocking issue is resolved and re-reviewed.
