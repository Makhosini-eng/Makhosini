# Repository inventory — WORLD ENGINE module integration

**Audit date:** 7 December 2026  
**Purpose:** record verified repository ownership, development branches, implementation and test evidence.

| Repository | Visibility/access | Current evidence | Decision |
|---|---|---|---|
| `Makhosini-eng/Makhosini` | Connected; admin/read/write | Existing Service Desk source; integration development branch created | Control plane and Cloudflare app consumer |
| `capitalempire41-del/capital-king-revenue-hub` | Connected; admin/read/write; private | API Worker, D1 migration, tests and API contract on `world-engine/revenue-hub-api` | Revenue Hub provider module |
| `capitalempire41-del/makhosini-eng21` | Repository exists; currently empty | No source files or deployable code found | Not used as source of truth |
| `capitalempire41-del/CAPITAL-KING-Mining-Intelligence` | Repository exists; currently empty | No source files or deployable code found | Not yet registered as an implemented module |

## Implemented development branches

### Revenue Hub API

- Repository: `capitalempire41-del/capital-king-revenue-hub`
- Branch: `world-engine/revenue-hub-api`
- Main code: `src/worker.js`
- D1 migration: `migrations/0001_init.sql`
- API contract: `docs/API_AND_TENANT_MODEL.md`
- Test evidence: 13 Node API/JWT/error-path tests and 5 Python SQLite migration/tenant isolation/persistence tests passed in GitHub Actions.
- Deployment: not performed; D1 and Access environment values remain placeholders.

### Cloudflare Service Desk application

- Repository: `Makhosini-eng/Makhosini`
- Branch: `world-engine/revenue-hub-integration`
- App: `app/index.html`
- Worker proxy: `src/index.js`
- Worker configuration: `wrangler.jsonc`
- Integration: same-origin `/api/v1/*` routed through the `REVENUE_HUB_API` Cloudflare service binding.
- Browser test evidence: Playwright passed at desktop 1365×900 and mobile 390×844. API responses were mocked for the browser test; live D1 connectivity was not tested.
- Wrangler configuration/bundle validation: `wrangler deploy --dry-run` passed; no deployment was performed.
- Deployment: not performed.

## Security and environment prerequisites

The Revenue Hub API requires:
1. A provisioned D1 database and real database ID.
2. Cloudflare Access team domain and application audience.
3. A tenant row and a membership row for a verified Access JWT subject.
4. The Revenue Hub Worker deployed in the same Cloudflare account as the consumer Worker.
5. The `REVENUE_HUB_API` service binding configured and deployed with the app Worker.

No credentials or customer data were committed. No production branch was changed, and no deployment was initiated.

## Evidence status

CI verification proves syntax, unit behavior, SQLite schema behavior and mocked browser integration. It does not prove production authentication, Cloudflare service-binding availability, live D1 persistence, live cross-tenant denial or operational uptime. Those remain explicit release gates.
