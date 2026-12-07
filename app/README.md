# CAPITAL KING Service Desk

The browser interface is now a client for the authenticated Service Desk staging API. It no longer writes business records to browser local storage.

## Staging architecture
- Static interface served by a dedicated Cloudflare Worker: `capital-king-service-desk-staging`.
- Server-side persistence in Cloudflare D1 database `capital-king-dev`, binding `DB`.
- Cloudflare Access JWT signature, issuer, audience, and expiry verification in the Worker.
- Tenant membership and tenant status checked against D1 for every protected request.
- Server-side role enforcement: owner/admin/agent can write; viewer is read-only.
- Tenant state is scoped by a server-resolved tenant ID.
- Optimistic revisions prevent silent overwrite of concurrent edits.
- State writes and audit event inserts execute in one D1 batch.
- No customer messages, email, WhatsApp, payments, or public posts are sent.

## Important staging prerequisites
The staging deployment is not open for customer use until a Cloudflare Access application is configured, the exact issuer and audience are set as Worker variables, and an owner membership is provisioned using a verified Access identity. Until then, protected API requests fail closed.

Use synthetic test records only during staging. The current UI saves a tenant workspace snapshot; before production, replace this coarse-grained snapshot API with per-record CRUD and add full tenant-crossing and role-matrix integration tests.

## Verify
- `npm install`
- `npm test`
- `npm run dev`

Deployment and D1 migration instructions are in `docs/SERVICE_DESK_SAAS_STAGING.md`.
