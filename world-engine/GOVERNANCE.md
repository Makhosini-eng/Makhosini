# World Engine governance and autonomy contract

## Autonomy tiers

### Tier 0 — observe
Read approved data, classify, summarise, calculate and monitor. No external changes.

### Tier 1 — prepare
Draft recommendations, quotations, reports, messages, plans and proposed actions. Outputs remain drafts.

### Tier 2 — bounded execution
Routine, reversible, low-impact operations may be automated only after a workflow owner defines allowed inputs, limits, monitoring, rollback and exception handling.

### Tier 3 — human approval required
Explicit approval for external communications, publishing, purchases, subscriptions, financial transfers or trades, customer data disclosure, sensitive-data processing, account/security changes, legal commitments, and irreversible deletion or submission.

### Tier 4 — prohibited
Credential theft, security bypass, deception, unauthorized access, evasion of platform safeguards, manipulation, unlawful activity or actions intended to harm people.

## Approval record
Each consequential action must record: requesting actor, exact action, target, purpose, data classification, estimated cost/risk, evidence, approver, decision, timestamp, execution result and rollback/incident reference where relevant.

Approval is specific to the described action and does not grant blanket permission for future actions.

## Fail-safe defaults
- Deny by default when permissions, identity, scope or evidence are unclear.
- Stop on unexpected output, policy conflict, security alert or exceeded cost/time limit.
- Use least privilege and short-lived credentials.
- Never place secrets or personal data in source control or logs.
- Maintain a human appeal/override route.
- Separate projected value from realised revenue and measured impact.
- Preserve a manual operating path if an AI component fails.

## Risk lifecycle
Apply the NIST AI RMF pattern: GOVERN, MAP, MEASURE and MANAGE. Identify context and stakeholders, assess benefits and harms, test performance and uncertainty, prioritise risks, monitor deployed behaviour and retire systems safely when controls are inadequate.

## Release gates
1. Intended purpose and affected people documented.
2. Data sources and rights verified.
3. Threat model and privacy impact reviewed.
4. Tests and failure modes documented.
5. Human oversight and escalation paths tested.
6. Rollback and incident response available.
7. Owner accepts operational responsibility.
