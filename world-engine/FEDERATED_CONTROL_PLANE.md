# WORLD ENGINE — Federated Control Plane

**Status:** Architecture and module registry implemented in a development branch; not yet an operational production control plane.  
**Control repository:** `Makhosini-eng/Makhosini`  
**Control-plane branch:** `world-engine/federated-control-plane-2026-12`

## Decision

This repository is the WORLD ENGINE control plane. Domain repositories remain independently owned and deployable. WORLD ENGINE coordinates discovery, policy, workflows, observability and evidence through explicit contracts; it does not absorb or silently rewrite module code.

## System boundaries

- **Control plane:** module registry, policy definitions, workflow orchestration, integration health, evidence index and operational reporting.
- **Domain modules:** own their application logic, data stores, release cycles and domain-specific tests.
- **Integration adapters:** narrow interfaces that authenticate, validate, transform and exchange approved information.
- **Evidence plane:** append-oriented records of decisions, actions, test results, releases and measured outcomes. Never log credentials or raw sensitive customer data.

## Registered development modules

1. **CAPITAL KING Service Desk / Cloudflare app** — consumer branch `world-engine/revenue-hub-integration`; routes same-origin API calls through a Cloudflare service binding. Wrangler `deploy --dry-run` passed, and Playwright browser smoke passed at desktop and mobile viewports.
2. **CAPITAL KING Revenue Hub** — provider branch `world-engine/revenue-hub-api`; Cloudflare Worker API, D1 migration, Access JWT verification, tenant membership resolution, revision-controlled workspace state and audit events. Node and SQLite schema tests passed.

Both modules are registered as **CI-verified, not deployed**. Browser integration used mocked API responses. A live Cloudflare Access + service binding + D1 round-trip and live cross-tenant denial test remain mandatory before the lifecycle can advance to CONNECTED or APPROVED.

## Required integration principles

1. Default to read-only discovery until a module's owner and permissions are verified.
2. Use documented, versioned APIs or validated event contracts; never share database credentials.
3. Every cross-module request carries a correlation ID and an idempotency key where it can cause a write.
4. Enforce organisation/tenant scope at the receiving service, not merely in the caller.
5. Fail closed on unknown identity, unsupported schema, invalid signature, stale permission or ambiguous tenant.
6. Separate advisory AI output from deterministic business rules and human decisions.
7. External communication, publishing, spending, financial actions, security changes and production deployment require specific human approval.
8. Each module must remain usable through its own supported operating path if the control plane is unavailable.

## Module lifecycle

`DISCOVERED → REVIEWED → CONTRACTED → REGISTERED → CONNECTED → TESTED → APPROVED → MONITORED`

A module may be suspended or quarantined when credentials expire, health checks fail, contract compatibility breaks, tenant isolation is uncertain or security evidence is inadequate.

## Current evidence and limitations

The existing prototype remains a separate synthetic/local foundation. It is not evidence of production authentication, tenant isolation, backend persistence, real payment verification, live AI integration or customer revenue.

The Revenue Hub uses a tenant-scoped D1 JSON workspace aggregate for the current Service Desk contract. It is a first persistent backend, not yet a normalized enterprise data warehouse or payment ledger. No payment provider or bank feed is connected. Reported revenue must not be treated as collected revenue without verified payment evidence.

The repository inventory and module registry contain the current exact owners, branches, paths, evidence and deployment blockers. The separate `capitalempire41-del/makhosini-eng21` repository is empty and is not the source of the Cloudflare app; the current app source is in `Makhosini-eng/Makhosini`.

## Release gates

No module is production-connected until its owner, repository, environment, data classification, API contract, auth scopes, threat model, tenant boundary, live integration test evidence, rollback procedure and human approver are recorded.
