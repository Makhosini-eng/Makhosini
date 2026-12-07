-- Idempotent completion/repair migration for the Service Desk tenant state and lookup index.
CREATE INDEX IF NOT EXISTS sd_memberships_email_status
  ON sd_memberships(email, status);

CREATE TABLE IF NOT EXISTS sd_tenant_state (
  tenant_id TEXT PRIMARY KEY REFERENCES sd_tenants(id) ON DELETE CASCADE,
  data_json TEXT NOT NULL CHECK (json_valid(data_json)),
  revision INTEGER NOT NULL DEFAULT 1 CHECK (revision >= 1),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_by TEXT NOT NULL
);
