begin;

create extension if not exists pgcrypto;
create schema if not exists promiseguard;

create table promiseguard.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 1 and 200),
  created_at timestamptz not null default now()
);

create table promiseguard.connectors (
  organization_id uuid not null,
  id uuid not null default gen_random_uuid(),
  kind text not null check (kind in ('shopify', 'support', 'manual')),
  external_account_id text not null,
  state text not null default 'disabled' check (state in ('disabled', 'active', 'error')),
  created_at timestamptz not null default now(),
  primary key (organization_id, id),
  unique (organization_id, kind, external_account_id),
  foreign key (organization_id) references promiseguard.organizations(id) on delete restrict
);

create table promiseguard.conversations (
  organization_id uuid not null,
  id uuid not null default gen_random_uuid(),
  connector_id uuid not null,
  external_id text not null,
  occurred_at timestamptz not null,
  created_at timestamptz not null default now(),
  primary key (organization_id, id),
  unique (organization_id, connector_id, external_id),
  foreign key (organization_id, connector_id)
    references promiseguard.connectors(organization_id, id) on delete restrict
);

create table promiseguard.raw_events (
  organization_id uuid not null,
  id uuid not null default gen_random_uuid(),
  connector_id uuid not null,
  conversation_id uuid,
  external_event_id text not null,
  event_kind text not null,
  occurred_at timestamptz not null,
  received_at timestamptz not null default now(),
  payload jsonb not null,
  payload_sha256 text not null check (payload_sha256 ~ '^[0-9a-f]{64}$'),
  primary key (organization_id, id),
  unique (organization_id, connector_id, external_event_id),
  foreign key (organization_id, connector_id)
    references promiseguard.connectors(organization_id, id) on delete restrict,
  foreign key (organization_id, conversation_id)
    references promiseguard.conversations(organization_id, id) on delete restrict
);

create table promiseguard.promises (
  organization_id uuid not null,
  id uuid not null default gen_random_uuid(),
  conversation_id uuid not null,
  source_event_id uuid not null,
  source_message_id text not null,
  source_span text not null,
  action text not null,
  due_at timestamptz,
  lifecycle text not null,
  extraction text not null,
  assertion_kind text not null,
  target jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (organization_id, id),
  foreign key (organization_id, conversation_id)
    references promiseguard.conversations(organization_id, id) on delete restrict,
  foreign key (organization_id, source_event_id)
    references promiseguard.raw_events(organization_id, id) on delete restrict
);

create table promiseguard.fulfillment_evidence (
  organization_id uuid not null,
  id uuid not null default gen_random_uuid(),
  connector_id uuid not null,
  source_event_id uuid not null,
  evidence_kind text not null,
  external_resource_id text not null,
  occurred_at timestamptz not null,
  facts jsonb not null,
  created_at timestamptz not null default now(),
  primary key (organization_id, id),
  unique (organization_id, connector_id, evidence_kind, external_resource_id),
  foreign key (organization_id, connector_id)
    references promiseguard.connectors(organization_id, id) on delete restrict,
  foreign key (organization_id, source_event_id)
    references promiseguard.raw_events(organization_id, id) on delete restrict
);

create table promiseguard.evaluations (
  organization_id uuid not null,
  id uuid not null default gen_random_uuid(),
  promise_id uuid not null,
  ruleset_version text not null,
  factors jsonb not null,
  display_status text not null,
  evaluated_at timestamptz not null default now(),
  primary key (organization_id, id),
  unique (organization_id, promise_id, ruleset_version),
  foreign key (organization_id, promise_id)
    references promiseguard.promises(organization_id, id) on delete restrict
);

create table promiseguard.incidents (
  organization_id uuid not null,
  id uuid not null default gen_random_uuid(),
  promise_id uuid not null,
  evaluation_id uuid not null,
  incident_type text not null,
  severity text not null check (severity in ('critical', 'high', 'medium', 'low')),
  amount_minor numeric(24, 0),
  currency char(3),
  state text not null default 'open' check (state in ('open', 'acknowledged', 'closed')),
  opened_at timestamptz not null default now(),
  closed_at timestamptz,
  primary key (organization_id, id),
  foreign key (organization_id, promise_id)
    references promiseguard.promises(organization_id, id) on delete restrict,
  foreign key (organization_id, evaluation_id)
    references promiseguard.evaluations(organization_id, id) on delete restrict,
  check ((amount_minor is null) = (currency is null)),
  check ((state = 'closed') = (closed_at is not null))
);

create table promiseguard.audit_events (
  organization_id uuid not null,
  id uuid not null default gen_random_uuid(),
  actor_type text not null check (actor_type in ('user', 'system', 'connector')),
  actor_id text not null,
  action text not null,
  aggregate_type text not null,
  aggregate_id uuid not null,
  occurred_at timestamptz not null default now(),
  request_id text,
  details jsonb not null default '{}'::jsonb,
  primary key (organization_id, id),
  foreign key (organization_id) references promiseguard.organizations(id) on delete restrict
);

create index promises_due_idx
  on promiseguard.promises (organization_id, due_at)
  where lifecycle in ('active', 'condition_pending');
create index raw_events_received_idx
  on promiseguard.raw_events (organization_id, received_at desc);
create index audit_events_aggregate_idx
  on promiseguard.audit_events (organization_id, aggregate_type, aggregate_id, occurred_at desc);
create index incidents_open_idx
  on promiseguard.incidents (organization_id, opened_at desc)
  where state <> 'closed';

create or replace function promiseguard.reject_append_only_change()
returns trigger
language plpgsql
as $$
begin
  raise exception using
    errcode = '55000',
    message = format('%I is append-only', tg_table_name);
end;
$$;

create trigger raw_events_append_only
before update or delete on promiseguard.raw_events
for each row execute function promiseguard.reject_append_only_change();

create trigger audit_events_append_only
before update or delete on promiseguard.audit_events
for each row execute function promiseguard.reject_append_only_change();

alter table promiseguard.organizations enable row level security;
alter table promiseguard.organizations force row level security;

create policy tenant_isolation on promiseguard.organizations
for all
using (id = nullif(current_setting('app.organization_id', true), '')::uuid)
with check (id = nullif(current_setting('app.organization_id', true), '')::uuid);

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'connectors', 'conversations', 'raw_events', 'promises',
    'fulfillment_evidence', 'evaluations', 'incidents', 'audit_events'
  ]
  loop
    execute format('alter table promiseguard.%I enable row level security', table_name);
    execute format('alter table promiseguard.%I force row level security', table_name);
    execute format(
      'create policy tenant_isolation on promiseguard.%I for all using
       (organization_id = nullif(current_setting(''app.organization_id'', true), '''')::uuid)
       with check
       (organization_id = nullif(current_setting(''app.organization_id'', true), '''')::uuid)',
      table_name
    );
  end loop;
end
$$;

revoke all on schema promiseguard from public;
revoke all on all tables in schema promiseguard from public;
revoke all on all functions in schema promiseguard from public;

comment on schema promiseguard is
  'PromiseGuard production schema; application transactions must set app.organization_id locally.';
comment on table promiseguard.raw_events is
  'Immutable source records. Corrections are new events, never updates.';
comment on table promiseguard.audit_events is
  'Immutable security and business audit trail. Details must not contain secrets.';

commit;
