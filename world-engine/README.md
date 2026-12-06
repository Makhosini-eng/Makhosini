# CAPITAL KING WORLD ENGINE — isolated prototype

## Purpose
A modular proof of concept for a human-centred intelligence and economic coordination layer. The mission spans economic opportunity, human development, technology, sustainable resources, financial intelligence and measurable global impact.

## Open locally
Open `index.html` in a modern browser. No build step, package installation, API key or paid service is required.

## Prototype modules
- Overview and operational metrics
- Opportunity intake and validation pipeline
- Initiative design and ownership
- Human approval queue for consequential actions
- Impact measurement register
- Resource and capability register
- JSON export and local reset

## Data and safety
- All records are stored in the current browser's local storage.
- Use fictional or non-sensitive data only.
- No backend, authentication, encryption at rest, multi-tenant isolation, server sync, backups, AI inference or external integrations are included.
- Approval decisions are simulated records only. They do not send messages, publish content, spend money, trade, or modify accounts.
- Never store passwords, financial credentials, identity numbers, health data or confidential customer records.

## Production gate
Before real users or real data: implement server-side authentication and authorization, tenant isolation, encrypted transport and storage, input validation, rate limits, auditable event history, backup/restore, retention/deletion, privacy notices and jurisdiction-specific legal review. Add a threat model, security tests, accessibility tests, independent review and incident response procedures.

## Architecture direction
The World Engine should coordinate bounded domain modules through explicit contracts. The Service Desk remains a separate first commercial product. Production integrations must be read-only first; write actions require scoped authorization, idempotency, audit records and human approval for consequential operations.

## Verification
See `GOVERNANCE.md` and `TEST_PLAN.md`. This branch intentionally does not modify the existing `app/` deployment path or production configuration.
