# Service Desk SaaS staging

## Isolation boundary

- Worker name: `capital-king-service-desk-staging`.
- D1 binding: `DB` -> `capital-king-dev` only.
- No production Worker or Revenue Hub database is referenced by this configuration.
- The existing `makhosini-eng21` production Worker is not changed by this branch.
- The Revenue Hub repository and database are not part of this deployment.

## Authentication

Cloudflare Access is the identity provider. Before allowing real users:
1. Create an Access self-hosted application for the staging Worker hostname.
2. Configure an allow policy for the intended test identities.
3. Set Worker variables `ACCESS_TEAM_DOMAIN` (issuer, e.g. `https://<team>.cloudflareaccess.com`) and `ACCESS_AUD` (the exact Access application AUD tag).
4. The Worker verifies the RS256 signature against Cloudflare Access JWKS and validates issuer, audience, expiry, and not-before.
5. The verified email must have an active row in `sd_memberships`, and its tenant must be active. Missing membership denies access.

Do not put an Access secret, API token, or private key in Git. Use Worker secrets/variables through the Cloudflare dashboard or CI secrets.

## First tenant bootstrap (after Access policy is verified)

Apply the migration first. Then create one tenant and its owner membership using the exact email returned by the verified Access identity. Use a generated random tenant ID and membership ID; do not use customer-supplied tenant IDs.

```sql
INSERT INTO sd_tenants (id, name, status)
VALUES ('<random-tenant-id>', 'CAPITAL KING Service Desk', 'active');

INSERT INTO sd_memberships (id, tenant_id, email, role, status)
VALUES ('<random-membership-id>', '<random-tenant-id>', '<verified-access-email>', 'owner', 'active');
```

Never seed a real user until the Access identity and intended tenant ownership are confirmed.

## Data and authorization model

- All protected state reads and writes require a valid Cloudflare Access JWT.
- Tenant identity comes from the database membership, never from a request body.
- If an identity belongs to multiple tenants, the caller must select an existing membership via `X-Tenant-ID`; the Worker verifies it.
- Owner, admin, and agent can write; viewer is read-only.
- Tenant and membership status are checked on every request.
- Writes use optimistic revision checks. Concurrent writes fail with HTTP 409 instead of silently overwriting another user's changes.
- State mutation and audit event insertion execute in one D1 batch. The audit insert occurs only if the state write changed exactly one row.
- Audit metadata contains the new revision and action, not the customer record payload.

## Test and deployment

`npm ci && npm test` validates the Worker fail-closed behavior. The GitHub Actions workflow is scoped only to `service-desk-saas-staging` and deploys the staging Worker using the `capital-king-dev` database. It never targets `makhosini-eng21` or the Revenue Hub database.

Before production: add full tenant-crossing integration tests, validate role matrices, test concurrent writes, configure backups/restore, privacy/retention controls, rate limits, and complete a security review. A passing staging test is not production approval.
