# WORLD ENGINE contract — Revenue Hub API v1

**Lifecycle:** registered after CI verification; not deployed or production-connected.  
**Provider:** `capitalempire41-del/capital-king-revenue-hub`  
**Provider branch:** `world-engine/revenue-hub-api`  
**Consumer:** `Makhosini-eng/Makhosini`  
**Consumer branch:** `world-engine/revenue-hub-integration`

## Transport

The Cloudflare-hosted Service Desk calls same-origin `/api/v1/*` endpoints. Its Worker forwards those requests through the `REVENUE_HUB_API` Cloudflare service binding. The API Worker is intended to remain private and has no public workers.dev endpoint.

## Authentication and tenant boundary

- The app hostname must be protected by Cloudflare Access.
- The API Worker verifies the forwarded Access JWT signature, issuer, audience, expiry and not-before claim against the team's JWKS.
- The verified JWT `sub` is resolved against `tenant_memberships`.
- The tenant identifier is derived only from that database membership.
- Client-supplied tenant identifiers are stripped and never used for routing.
- Missing or inactive membership fails closed.

## Endpoints

| Method | Path | Purpose |
|---|---|---|
| GET | `/health` | Non-sensitive service health |
| GET | `/api/v1/session` | Authenticated identity and role |
| GET | `/api/v1/state` | Read tenant workspace |
| PUT | `/api/v1/state` | Version-checked workspace update |

Workspace state currently contains enquiries, quotes and jobs. The API recalculates quote totals, bounds request sizes and record counts, uses optimistic revisions, and appends successful writes to `audit_events`.

## Error contract

- `400`: invalid request or workspace shape.
- `401`: missing/invalid Access identity or no active membership.
- `409`: stale workspace revision; reload before retry.
- `413`: payload exceeds configured limit.
- `500`: data service/internal failure.

## Verification evidence

- Revenue Hub GitHub Actions: Worker syntax, 13 Node tests (including a signed Access JWT verification case), and 5 SQLite migration/tenant-isolation/persistence tests passed.
- Service Desk GitHub Actions: Playwright browser smoke passed at desktop 1365×900 and mobile 390×844. The test stubs the authenticated API responses; it does not represent a live Cloudflare/D1 deployment.

## Deployment gates still open

A real D1 database ID, Access team domain, Access application audience, tenant row, verified identity-subject membership, and service-binding deployment are still required. No production deployment was performed. Do not mark this contract `CONNECTED` until a live authenticated D1 round-trip and cross-tenant denial test have passed.
