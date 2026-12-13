# CAPITAL KING Service Desk — isolated staging v2

This is a new, isolated staging implementation. It does not modify the existing `capital-king-dev` D1 database or current Worker.

## Security model
- Cloudflare Access must protect the Worker hostname and all preview/custom hostnames.
- The Worker independently validates the `Cf-Access-Jwt-Assertion` RS256 signature, issuer, audience, expiry and email claim.
- Tenant and role are resolved only from the verified email and D1 membership tables. No request-supplied tenant ID is trusted.
- Every application query is tenant-scoped.
- Viewer is read-only; staff/admin/owner may perform workflow writes.
- Enquiry, quotation, job and audit writes use D1 batch operations.
- A unique `(tenant_id, quote_id)` constraint prevents converting one accepted quote into duplicate jobs.
- Audit events are protected against UPDATE and DELETE by database triggers.
- Writes require an `Idempotency-Key` header.
- No localStorage persistence or unauthenticated customer-data endpoint is used.

## Provisioning sequence
1. Create a separate Cloudflare D1 database named `capital-king-service-desk-stage-v2-db`.
2. Replace the placeholder `database_id` in `wrangler.jsonc` with the new database UUID.
3. Apply `migrations/0001_init.sql` to that new database only.
4. Provision the initial tenant and owner membership through a reviewed, one-time SQL operation. Do not put personal email addresses in this public repository.
5. Create a Cloudflare Access self-hosted application for the new Worker hostname and allow only the approved administrator email(s).
6. Set `ACCESS_TEAM_DOMAIN` and `ACCESS_AUD` from the Access application configuration.
7. Deploy this Worker under the new staging name. Do not reuse the existing Worker name or production slot.
8. Verify unauthenticated requests are denied, authenticated requests work, cross-tenant access is denied, and the full enquiry → quote → accepted quote → job workflow passes.

## Local checks
Run `node --test test/*.test.js`. Deploy only after the staging database, Access application and tests are verified.
