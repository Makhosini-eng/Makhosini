# WORLD ENGINE — Federated Control Plane

**Status:** Architecture foundation — documented, not yet implemented or operational.
**Control repository:** `Makhosini-eng/Makhosini`
**Implementation branch:** `world-engine/federated-control-plane-2026-12`
**Base:** `capital-king/world-engine-prototype-2026-12`

## Decision

This repository is the proposed WORLD ENGINE control plane. Domain repositories remain independently owned and deployable. WORLD ENGINE coordinates discovery, policy, workflows, observability and evidence through explicit contracts; it does not absorb or silently rewrite module code.

## System boundaries

- **Control plane:** module registry, policy definitions, workflow orchestration, integration health, evidence index and operational reporting.
- **Domain modules:** own their application logic, data stores, release cycles and domain-specific tests.
- **Integration adapters:** narrow interfaces that authenticate, validate, transform and exchange approved information.
- **Evidence plane:** append-oriented records of decisions, actions, test results, releases and measured outcomes. Never log credentials or raw sensitive customer data.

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

## Initial integration order

1. Service-business / Service Desk workflow as the first commercial module.
2. Revenue Hub as a read-only commercial reporting module.
3. Cloudflare-hosted application only after its repository, environment and deployment boundaries are verified.
4. Mining Intelligence and other domain systems after their ownership, interfaces and operational status are verified.

Trading, personal writing and other specialist workstreams remain logically isolated. They may publish explicitly approved summary events, but must not share unrestricted data or execution authority.

## Current evidence and limitations

The existing `world-engine/ARCHITECTURE.md`, `GOVERNANCE.md` and `STATUS.md` describe the prototype and its limits. The prototype is not evidence of production authentication, tenant isolation, backend persistence, real payment verification, live AI integration or customer revenue.

The connected GitHub integration currently lists `Makhosini-eng/Makhosini`. The `capitalempire41-del` account returned no repositories in the latest connected-account listing. Other repository names in project notes are therefore candidates for verification, not confirmed accessible modules.

## Release gates

No module is production-connected until its owner, repository, environment, data classification, API contract, auth scopes, threat model, tenant boundary, test evidence, rollback procedure and human approver are recorded.
