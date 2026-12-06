# CAPITAL KING WORLD ENGINE — architecture

## Product role
World Engine is the intelligence, governance and coordination layer. It is not a replacement for the Service Desk or other domain products. The Service Desk remains the first commercial workflow; World Engine helps identify opportunities, coordinate bounded initiatives, govern actions and measure outcomes.

## Logical layers
1. **Experience layer** — responsive web dashboard for operators, business owners and reviewers.
2. **Intelligence layer** — opportunity classification, evidence synthesis, prioritisation, drafting and recommendations. Model outputs are advisory and labelled as such.
3. **Domain modules** — service operations, agriculture/resources, education/skills, financial intelligence and impact measurement. Each module owns its own data model and acceptance tests.
4. **Workflow orchestration** — explicit state machines, task queues, retries, idempotency keys and exception routing.
5. **Governance layer** — identity, role/permission policy, approval records, policy checks, audit history and kill switches.
6. **Integration adapters** — narrow, replaceable connectors with least-privilege scopes. Start read-only; keep writes disabled until separately approved.
7. **Data layer** — tenant-scoped operational records, evidence references, event history, retention rules and export/restore.

## Core workflow contract
`ProblemCaptured → EvidenceReviewed → OpportunityValidated → InitiativeDesigned → HumanDecision → ControlledExecution → OutcomeMeasured`

Each transition records actor, timestamp, input version, decision reason and evidence reference. A failed or ambiguous transition returns to a human queue; it must not silently advance.

## Core entities
- Opportunity: problem, affected beneficiary, sector, geography, evidence, hypothesis, expected impact, status and owner.
- Initiative: source opportunity, deliverable, owner, success metric, budget ceiling and lifecycle status.
- Approval: exact action, target, purpose, data class, risk, cost, approver, decision and timestamp.
- Resource: capability or asset, availability, evidence, owner and constraints.
- Outcome: initiative, metric, observed value, period, source and verification status.
- Audit event: actor, action, object, timestamp, result, correlation/idempotency key and redacted metadata.

## Autonomy model
- **Observe:** approved read-only retrieval and monitoring.
- **Prepare:** drafts, calculations, summaries and recommendations.
- **Bounded execution:** reversible, low-impact operations within documented thresholds, with logs and rollback.
- **Human approval:** external communication, publishing, spending, financial actions, sensitive data, account/security changes and irreversible actions.
- **Prohibited:** unauthorized access, bypassing safeguards, deception, credential abuse or unlawful harm.

## Technology strategy
Retain GitHub as source control and review. Reuse the existing static Service Desk foundation for its current use case. Evaluate a backend only when multi-user persistence is required; then add authentication, tenant isolation, server-side authorization, relational storage, audit events and backups before real customer data. Keep model providers replaceable and domain calculations deterministic.

## Commercial strategy
1. Prove the Service Desk workflow with a real service business.
2. Validate one repeated customer pain point and willingness to pay.
3. Convert repeated workflows into documented, testable modules.
4. Expand into adjacent sectors only when evidence supports the move.
5. Build acquisition readiness through customer retention, recurring revenue, clean IP provenance, security evidence, low operating costs and documented integrations.

## Non-goals for this prototype
No live AI agent, production database, authentication, tenant separation, customer data, payments, trading, messaging, posting, deployment or autonomous external action.
