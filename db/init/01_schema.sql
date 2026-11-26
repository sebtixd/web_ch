-- GhostCloud schema. Applied once by the postgres container on first boot.
-- All identifiers are UUIDs; no sequential resource IDs are used anywhere.

CREATE TABLE tenants (
    id            uuid PRIMARY KEY,
    slug          text UNIQUE NOT NULL,
    name          text NOT NULL,
    plan          text NOT NULL,
    domain        text NOT NULL,
    created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE users (
    id            uuid PRIMARY KEY,
    tenant_id     uuid NOT NULL REFERENCES tenants(id),
    email         text UNIQUE NOT NULL,
    password_hash text NOT NULL,
    full_name     text NOT NULL,
    job_title     text NOT NULL,
    role          text NOT NULL CHECK (role IN ('member', 'admin')),
    status        text NOT NULL DEFAULT 'active',
    created_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_users_tenant ON users(tenant_id);

CREATE TABLE documents (
    id             uuid PRIMARY KEY,
    tenant_id      uuid NOT NULL REFERENCES tenants(id),
    title          text NOT NULL,
    classification text NOT NULL,
    body           text NOT NULL,
    owner_id       uuid NOT NULL REFERENCES users(id),
    created_at     timestamptz NOT NULL DEFAULT now(),
    updated_at     timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_documents_tenant ON documents(tenant_id);

CREATE TABLE invoices (
    id           uuid PRIMARY KEY,
    tenant_id    uuid NOT NULL REFERENCES tenants(id),
    number       text UNIQUE NOT NULL,
    counterparty text NOT NULL,
    amount_cents integer NOT NULL,
    currency     text NOT NULL DEFAULT 'USD',
    status       text NOT NULL CHECK (status IN ('paid', 'open', 'overdue', 'draft')),
    issued_at    timestamptz NOT NULL,
    due_at       timestamptz NOT NULL,
    document_id  uuid REFERENCES documents(id)
);
CREATE INDEX idx_invoices_tenant ON invoices(tenant_id);

CREATE TABLE reports (
    id           uuid PRIMARY KEY,
    tenant_id    uuid NOT NULL REFERENCES tenants(id),
    share_ref    uuid UNIQUE NOT NULL,
    title        text NOT NULL,
    category     text NOT NULL,
    sensitivity  text NOT NULL CHECK (sensitivity IN ('internal', 'confidential', 'restricted')),
    status       text NOT NULL,
    summary      text NOT NULL,
    body         text NOT NULL,
    owner_id     uuid NOT NULL REFERENCES users(id),
    created_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_reports_tenant ON reports(tenant_id);

-- A "context" is the tenant scope used by asynchronous/reporting services.
-- It is separate from the JWT tenant claim and can be shared with partners.
CREATE TABLE audit_contexts (
    id            uuid PRIMARY KEY,
    tenant_id     uuid NOT NULL REFERENCES tenants(id),
    owner_user_id uuid NOT NULL REFERENCES users(id),
    label         text NOT NULL,
    kind          text NOT NULL CHECK (kind IN ('primary', 'partner')),
    visibility    text NOT NULL CHECK (visibility IN ('private', 'shared')),
    status        text NOT NULL DEFAULT 'active',
    created_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_contexts_tenant ON audit_contexts(tenant_id);

CREATE TABLE context_grants (
    context_id        uuid NOT NULL REFERENCES audit_contexts(id),
    grantee_tenant_id uuid NOT NULL REFERENCES tenants(id),
    permission        text NOT NULL CHECK (permission IN ('read_metadata', 'export_artifacts')),
    created_at        timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (context_id, grantee_tenant_id)
);

CREATE TABLE report_exports (
    id          uuid PRIMARY KEY,
    tenant_id   uuid NOT NULL REFERENCES tenants(id),
    user_id     uuid NOT NULL REFERENCES users(id),
    report_id   uuid NOT NULL REFERENCES reports(id),
    context_id  uuid NOT NULL REFERENCES audit_contexts(id),
    format      text NOT NULL,
    created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_exports_tenant ON report_exports(tenant_id);

CREATE TABLE background_jobs (
    id             uuid PRIMARY KEY,
    type           text NOT NULL,
    state          text NOT NULL,
    report_ref     uuid NOT NULL,
    report_title   text NOT NULL,
    tenant_name    text NOT NULL,
    context_label  text NOT NULL,
    scheduled_at   timestamptz NOT NULL,
    created_at     timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE activity_log (
    id          uuid PRIMARY KEY,
    tenant_id   uuid NOT NULL REFERENCES tenants(id),
    user_id     uuid NOT NULL REFERENCES users(id),
    action      text NOT NULL,
    method      text NOT NULL,
    endpoint    text NOT NULL,
    status_code integer NOT NULL,
    details     jsonb NOT NULL DEFAULT '{}'::jsonb,
    created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_activity_tenant ON activity_log(tenant_id, created_at DESC);

CREATE TABLE revoked_tokens (
    jti        uuid PRIMARY KEY,
    expires_at timestamptz NOT NULL
);
