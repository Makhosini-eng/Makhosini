# WORLD ENGINE — institutional readiness standard

**Status:** strategy and evidence specification; not a claim of certification, compliance, production readiness or investment-grade assurance.
**Environment:** isolated development branch only. Production remains unchanged.

## 1. Product thesis

World Engine is a governed intelligence and orchestration platform for turning fragmented information, real-world needs and available resources into traceable decisions and measurable outcomes.

It must solve a real problem for its first service-business customer while being architected toward independent operation, multi-organisation use, controlled integrations and external due diligence.

BlackRock is one possible future strategic audience among many. No relationship, interest or acquisition likelihood is implied. The product must be valuable without any particular acquirer.

## 2. Non-negotiable product properties

1. **Independent operation:** documented ownership, deployment, recovery, administration, monitoring and support. Critical workflows cannot depend on undocumented founder intervention.
2. **Evidence-linked decisions:** material recommendations and state transitions link to source evidence, accountable owner, timestamp and version.
3. **Human-governed autonomy:** explicit least-privilege permissions and risk tiers. External, financial, legal, security-sensitive and irreversible actions require specific human approval.
4. **Tenant isolation:** one organisation cannot read or change another organisation's records. This is a release blocker before multi-tenant customer use.
5. **Reliable records:** auditable event history, retention and deletion rules, backup/restore tests, exportability and data lineage.
6. **Replaceable dependencies:** model providers and integrations sit behind documented interfaces. Deterministic business rules do not depend on model output.
7. **Measured value:** product claims tie to a defined metric, baseline, observation period, source and verification status.
8. **Human fallback:** critical workflows have a documented manual route when automation or an integration fails.

## 3. First market and expansion discipline

### First market: service businesses

Validate one repeatable workflow with one service-business customer. Initial use cases may reduce quotation preparation time, missed follow-ups, approval delays or incomplete job records.

The commercial proof sequence is:

Customer problem verified → baseline recorded → workflow configured → customer pays → delivery completed → outcome measured → repeat use or renewal observed.

Projected revenue, simulated approvals, test fixtures and unpaid trials are not realised commercial traction.

Expand to another sector only when the first workflow has repeat usage, a named customer owner, a documented baseline and post-implementation result, known delivery/support cost, independently verified demand in the next sector, and assessed security/privacy/domain obligations.

## 4. Value measurement framework

Every metric must specify its definition, numerator/denominator where applicable, baseline, target, observation period, source system, owner, exclusions and verification status.

| Dimension | Candidate metric | Evidence required |
|---|---|---|
| Customer value | Median time to complete a defined workflow | Timestamped baseline and post-use records |
| Quality | First-pass completion rate | Acceptance criteria and rework log |
| Reliability | Successful workflow runs / attempted runs | System event records and incident exclusions |
| Adoption | Weekly active customer users / enabled users | Privacy-respecting usage events |
| Retention | Customers active at period end / eligible customers at period start | Billing and product records reconciled |
| Commercial | Recurring revenue, gross margin, acquisition cost, payback period | Reconciled accounting and sales records |
| Efficiency | Support hours per active customer; cost per completed workflow | Time records and cost allocation |
| Governance | Consequential actions with complete approval evidence / all consequential actions | Approval and audit-event records |
| Security | Open critical/high findings and remediation age | Independent testing and tracked remediation |
| Resilience | Restore-test success; recovery time and recovery point achieved | Dated backup/restore exercise reports |

Do not publish a metric until its definition and evidence source are stable. Label estimates, self-reported values, synthetic test data and independently verified results separately.

## 5. Technical and operational release gates

### Gate A — prototype integrity
- Desktop and responsive-mobile browser tests completed.
- Opportunity, validation, initiative, approval, impact, resource, export and reset flows tested.
- Keyboard navigation, accessible labels, focus states, touch target sizing and error handling reviewed.
- No critical runtime errors or data-loss defects.
- Synthetic data only.

### Gate B — first controlled customer pilot
- Product purpose, customer responsibilities and support boundaries documented.
- Authentication and server-side authorization implemented and tested.
- Tenant isolation verified with negative cross-tenant tests.
- Data classification, privacy notice, lawful basis and retention/deletion rules reviewed for the applicable jurisdiction.
- Backups, restore, incident response, monitoring and manual fallback tested.
- No autonomous external action without a specific approval policy.

### Gate C — repeatable commercial operation
- More than one independent customer can be onboarded without custom changes to core logic.
- Usage, support, delivery cost, gross margin and retention are measured.
- Service levels and support escalation are documented.
- Integrations have scopes, owners, failure handling and revocation procedures.
- Customer data can be exported in a usable format.

### Gate D — institutional diligence
- Independent security assessment and remediation evidence.
- Architecture, data flows, threat model and software bill of materials available.
- Access reviews, change management, incident logs and business continuity evidence available.
- Financial statements and revenue recognition records reconciled.
- Customer contracts, data-processing terms, IP assignments and third-party licences reviewed.
- IP provenance documented for material code, models, datasets, brands and content.
- Privacy, regulatory and sector-specific obligations mapped with qualified counsel where required.
- Material claims supported by reproducible evidence.

Passing a gate requires recorded evidence and an accountable reviewer; a checklist alone is not proof.

## 6. Governance and autonomy controls

Default policy:
- **Observe:** read only approved sources.
- **Prepare:** generate drafts, calculations and recommendations.
- **Bounded execution:** only reversible, low-impact operations within documented limits, with monitoring and rollback.
- **Human approval:** spending, transfers, trades, publishing, customer/third-party communications, sensitive data disclosure, security/account changes, legal commitments and irreversible actions.
- **Prohibited:** unauthorized access, deception, safeguard bypass, unlawful activity or harmful actions.

Each approval binds to the exact action, target, purpose, data class, risk, estimated cost, approver, validity scope, decision and execution result. One approval is not blanket permission for future actions.

## 7. Independence and continuity requirements

Before claiming independent operation, demonstrate:
- at least two authorised administrators with documented role separation;
- reproducible build and deployment from version-controlled source;
- secrets stored outside source control and rotated under a documented procedure;
- monitoring, alert ownership and incident escalation;
- tested backup restoration and documented recovery objectives;
- dependency inventory, licence review and replacement plans for critical vendors;
- administrator and customer documentation sufficient for a trained operator to run core workflows;
- manual fallback for critical customer operations.

## 8. Acquisition and diligence evidence room

Maintain a controlled, versioned evidence room containing:
1. Corporate structure, beneficial ownership and authority records.
2. IP register, founder/employee/contractor assignments and open-source licence inventory.
3. Product roadmap, architecture diagrams, data-flow diagrams and release history.
4. Security policies, threat model, penetration-test reports and remediation evidence.
5. Privacy records, data-processing agreements, retention schedule and incident register.
6. Customer contracts, anonymised case studies, usage and retention evidence.
7. Reconciled financial statements, revenue cohorts, margins, liabilities and forecasts clearly separated.
8. Vendor contracts, service dependencies, licences and business continuity plans.
9. Governance decisions, risk register, model evaluations and human-oversight records.
10. Reproducible demonstrations of customer outcomes.

Evidence-room access must be permission-controlled and logged. Never place customer personal data, credentials or secrets in public repositories.

## 9. Current known limitations

The current prototype is a browser-local sandbox. It does not provide production authentication, tenant isolation, server-side audit history, encrypted server storage, live AI, verified payment processing, production integrations or independently measured customer outcomes. Synthetic-harness tests are not equivalent to real-browser or production tests.

These limitations remain visible in status reports until closed with evidence.

## 10. Immediate execution order

1. Complete real-browser desktop and responsive-mobile QA on the isolated development branch.
2. Fix defects and repeat the same tests; preserve production.
3. Turn the first service-business workflow into a narrow, customer-testable product.
4. Establish a baseline and deliver a controlled pilot only after required security and privacy gates.
5. Obtain the first verified payment and record successful delivery.
6. Measure outcome and delivery economics.
7. Add backend, identity, tenant isolation and audit infrastructure against documented requirements and before real multi-user/customer data.
8. Build the institutional evidence room continuously, not retrospectively.

**Operating rule:** build → test → measure → secure → document → release only with approval. Never describe a feature as implemented, tested, deployed or verified unless the corresponding evidence exists.


## 11. Founder-independence and multi-organisation acceptance tests

These are mandatory demonstrations, not aspirational statements.

### Founder-independence test
A trained operator who is not the founder must be able to:
- provision a test organisation and its authorised users from written instructions;
- configure and run the core workflow without founder-only credentials or undocumented intervention;
- diagnose a seeded routine failure using the runbook and monitoring;
- export the organisation's records and restore a backup in a test environment;
- escalate an incident using the documented ownership and support process.

Record operator identity/role, procedure version, elapsed time, intervention required, defects and evidence. The test fails if founder-only knowledge, credentials or manual database edits are needed.

### Multi-organisation isolation test
Create at least two synthetic organisations with separate users and records. Test positive access within each organisation and negative access across organisations for every read, write, search, export, attachment and administrative path. Include direct API/object-ID manipulation and role-escalation attempts. The test passes only when cross-tenant access is denied server-side and the denial is logged without leaking record contents.

### Permission and audit test
For each role, maintain an explicit permission matrix. Exercise allowed and denied actions. Every consequential state change must produce an append-only event with actor, organisation, action, target, timestamp, outcome, approval reference where required and correlation identifier. Verify ordinary users cannot edit or erase audit history.

### IP ownership test
Maintain an asset-level IP register covering source code, documentation, designs, brands, datasets, model prompts/evaluations and other material assets. For each asset record creator, creation date, origin, repository/location, applicable third-party/open-source licence, assignment or licence evidence, restrictions and unresolved claims. No asset may be represented as exclusively owned until chain-of-title evidence is reviewed.

### Customer-outcome proof test
For each pilot, retain the agreed problem statement, baseline, metric definition, customer acceptance criteria, delivery record, post-use measurement, customer confirmation and payment/reconciliation evidence. Separate synthetic tests, estimates, unpaid pilots and verified paid deployments in all reporting.

### Due-diligence claim rule
Every material claim in sales, investor or acquisition materials must point to a dated evidence item, its owner, scope and verification status. Unsupported claims are removed or explicitly labelled as hypotheses. Independent reviewers must be able to reproduce material test results from the documented environment and version.
