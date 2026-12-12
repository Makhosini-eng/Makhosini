-- Cloudflare D1 identity and audit schema for the private inventory application.
-- Inventory stock remains in the tenant's protected Google Spreadsheet.
PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS tenants (
 id TEXT PRIMARY KEY, name TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','suspended'))
);
CREATE TABLE IF NOT EXISTS memberships (
 tenant_id TEXT NOT NULL REFERENCES tenants(id), email TEXT NOT NULL,
 role TEXT NOT NULL CHECK(role IN ('owner','admin','operator','viewer')),
 status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','suspended')),
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 PRIMARY KEY(tenant_id,email)
);
CREATE INDEX IF NOT EXISTS memberships_email_idx ON memberships(email);
CREATE TABLE IF NOT EXISTS audit_events (
 id TEXT PRIMARY KEY, tenant_id TEXT NOT NULL REFERENCES tenants(id),
 actor_email TEXT NOT NULL, actor_role TEXT NOT NULL, action TEXT NOT NULL,
 entity_type TEXT NOT NULL, entity_id TEXT, request_id TEXT NOT NULL,
 outcome TEXT NOT NULL CHECK(outcome IN ('success','denied','error')),
 details_json TEXT NOT NULL DEFAULT '{}',
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 UNIQUE(tenant_id,request_id)
);
CREATE INDEX IF NOT EXISTS audit_tenant_date_idx ON audit_events(tenant_id,created_at DESC);
