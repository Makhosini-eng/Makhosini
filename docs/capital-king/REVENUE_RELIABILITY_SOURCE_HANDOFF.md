# Legacy Source Handoff — CAPITAL KING Revenue & Reliability

**Status:** Source-preservation note; branch-only; no legacy implementation modified.  
**Created:** 2026-12-20  
**Repository:** Makhosini-eng/Makhosini  
**Target integration account:** capitalempire41-del

## Purpose

This repository remains the historical source and continuity record for WORLD ENGINE / CAPITAL KING work. The primary engineering and commercial platform is maintained in the separate `capitalempire41-del` account.

This branch establishes a safe handoff boundary. It does not authorize merging, deploying, deleting, rewriting history, or replacing any legacy code.

## Required source-reconciliation procedure

For every candidate module:
1. Record this repository, exact branch/ref and source commit SHA.
2. Record original file paths and preserve commit ancestry where practical.
3. Record license, dependencies, data model, external services and secret/configuration requirements.
4. Identify security assumptions, tenant boundaries, authentication/authorization behavior and known defects.
5. Run the existing tests before and after any port; add missing tests in the receiving development branch.
6. Compare the candidate against the primary implementation and document conflicts and deletions.
7. Open a pull request in the primary repository with a manifest and test evidence.
8. Keep this repository and its default branch unchanged until a separate reviewed decision says otherwise.

## Target ownership

- Primary integration and canonical contracts: `capitalempire41-del/capital-king-dev`.
- Revenue operations module: `capitalempire41-del/capital-king-revenue-hub`.
- Legacy source: this repository, `Makhosini-eng/Makhosini`.
- Service Desk staging and other specialist modules remain separate until their interfaces and security tests are reviewed.

## Economic outcome

The receiving system must support a verified revenue loop:

**prospect → qualified opportunity → quotation/offer → provider-confirmed payment → successful delivery → recorded net sale → repeat/referral follow-up.**

Do not treat leads, clicks, test callbacks, workflow runs, drafts or projected sales as income. Payment status must be based on authoritative provider evidence, and delivery must have its own receipt/evidence.

## Reliability requirements

- Tenant identity comes from verified server-side claims, not client-supplied identifiers.
- Payment events are signature-validated, idempotent and replay-safe.
- All material changes are auditable.
- Failed jobs are retried safely and eventually surfaced for human resolution.
- Secrets are never committed or printed in logs.
- Production and legacy branches remain protected; integrate by reviewed PR.
- Test in isolated staging with synthetic data before any live release.

## Inspection result — 2026-12-20

The inspected `capital-king/world-engine-prototype-2026-12` branch is a documentation-led starter foundation. Its README explicitly reports no production integrations, credentials or scheduled jobs. Its implementation plan describes a local prototype and integrations as future stages. Treat it as governance/design material until executable source is located and independently tested.

## Handoff status

No code has been imported from this branch by this note. No production service has been changed. The primary architecture and acceptance criteria are maintained in `capital-king-dev/docs/economic-development/DUAL_ACCOUNT_REVENUE_RELIABILITY.md`.


## Cross-account economic asset work — 2026-12-21

The primary development account has opened a separate draft pull request for an evidence-gated product asset factory: https://github.com/capitalempire41-del/capital-king-dev/pull/23. The implementation is isolated in `capital-king-dev` and is not copied into this legacy repository. This repository remains the source-preservation boundary; any future reuse requires an explicit source manifest, licence review, commit provenance and reviewed pull request.
