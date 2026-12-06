# CAPITAL KING WORLD ENGINE — baseline commercial and technical audit

**Audit date:** 2026-12-07  
**Repository:** `Makhosini-eng/Makhosini`  
**Audited branch:** `capital-king/world-engine-prototype-2026-12`  
**Audited branch head:** `4230e1781c13e0c4731c8e7dd69f41d34f1654c5`  
**Environment:** isolated development branch  
**Audit type:** repository and documented-evidence review; not a penetration test, browser test, legal opinion, financial audit or independent assurance report.

## 1. Executive finding

The repository contains two browser-local prototypes and a substantial set of architecture, workflow, governance and institutional-readiness documents. It does not yet evidence a production SaaS platform, multi-tenant service, independently operated company or revenue-generating World Engine.

The strongest existing commercial workflow is the Service Desk quotation-to-job process. However, the existing first-sale decision is specifically the South Africa Service Quotation Template at USD $4.99. That decision is recorded in `COMMERCIAL_PRIORITY.md`; this audit does not silently replace it with a Service Desk SaaS sale.

**Current classification:** documented prototype / pre-commercial validation.  
**Not evidenced:** paying customers, collected revenue, recurring revenue, production customer deployments, independent operator test, tenant isolation, production authentication, server-side audit, or institutional assurance.

## 2. Scope and evidence inspected

Reviewed on the audited development branch:

- `world-engine/index.html`
- `world-engine/STATUS.md`
- `world-engine/TEST_PLAN.md`
- `world-engine/ARCHITECTURE.md`
- `world-engine/GOVERNANCE.md`
- `world-engine/INSTITUTIONAL_READINESS.md`
- `world-engine/COMMERCIAL_PRIORITY.md`
- `world-engine/SERVICE_DESK_WORKFLOW_CONTRACT.md`
- `world-engine/24_HOUR_PLAN.md`
- `app/index.html`
- `app/README.md`
- `.github/workflows/pages.yml`
- `.github/workflows/cloudflare-workers.yml`
- `SECURITY.md`
- GitHub branch metadata for the development and production branches.

This is a source and documentation inspection. No live customer records, financial accounts or production data were accessed.

## 3. Existing assets

### A. World Engine prototype

The World Engine is a static HTML/CSS/JavaScript dashboard with local browser storage. The visible modules include opportunity intake, initiative design, human governance/approval records, impact records, resource records, export and reset.

The interface itself labels the environment as a local sandbox and states that no live integrations are connected. Approval actions are simulated records, not external execution.

### B. Service Desk prototype

The Service Desk is a separate static browser application for small service businesses. Its documented workflow is:

`Enquiry → Prepared quotation → Customer acceptance → Job → Payment record → Operational report`

Source and documentation describe quote acceptance evidence, accepted-quote-only job creation, duplicate-job prevention, job tracking, operator-attested payment entries, balance checks, JSON/CSV export and local reset.

The Service Desk is the closest existing workflow to a customer-facing service-business product. It is not currently a multi-user SaaS service.

### C. Architecture and governance assets

Existing documentation already specifies:
- logical product layers and workflow state transitions;
- autonomy tiers and human approval boundaries;
- customer value metrics and release gates;
- founder-independence and tenant-isolation acceptance tests;
- an institutional evidence-room structure.

These are design specifications, not proof that the specified controls have been implemented or passed.

## 4. Commercial position — preserve the existing decision

`world-engine/COMMERCIAL_PRIORITY.md` records the current first-sale product as the **South Africa Service Quotation Template**, intended price **USD $4.99**, with the product limited to the quotation template.

The same document explicitly says the Service Desk and World Engine are development assets, not the first paid offer, and that this first-sale programme should not be redirected without a new explicit decision.

The recorded release gates include:
1. Inspect the final customer PDF at actual page size.
2. Verify the editable customer version and buyer-safe copy link.
3. Verify the Payhip listing, price and description.
4. Verify the attached file and buyer delivery route.
5. Read-only verification of gateway, checkout, payout route and fees.
6. Approved non-persistent/sandbox buyer-flow test.
7. Authoritative evidence of the first real payment and confirmed delivery.

The existing commercial document says these gates were not all verified at its latest review. This audit does not claim a sale, live listing, successful checkout or delivery.

**Commercial decision:** retain the existing quotation-template first-sale path unless the owner explicitly changes it. Use the Service Desk as a later product/workflow validation asset; do not conflate template sales with SaaS recurring revenue.

## 5. Critical gaps

| Priority | Gap | Evidence / consequence | Required closure evidence |
|---|---|---|---|
| P0 | Real browser QA outstanding | Status and test plan explicitly say no real browser or Android device test has been completed | Dated desktop and mobile browser run, screenshots, console/runtime results, interaction evidence and retest log |
| P0 | Deployment workflow dispatch boundary | Both deployment workflows restrict automatic push deployments to `capital-king-small-business-mvp`, but both also include `workflow_dispatch`. Manual dispatch therefore remains a potential deployment path that must be explicitly guarded and tested | Workflow ref guard that rejects non-production refs, plus a safe validation of the guard; no deployment during this audit |
| P0 | No branch protection evidence | GitHub branch metadata reports protection disabled for the inspected production branch; development branch metadata also reports protection disabled | Configure appropriate protection/rulesets with required review/checks, then verify effective settings |
| P1 | No backend or identity layer | Both prototypes store records in browser local storage | Before real customer or multi-user use: authenticated identity, server-side authorization, tenant-scoped persistence and tested data access policies |
| P1 | No server-side audit trail | Local records can be changed by the browser user; no immutable server audit history | Append-only server audit events, access controls and tamper-resistance tests |
| P1 | Payment evidence is not independently verified | Service Desk payment records are operator attestations | Trusted provider/bank reconciliation evidence, separate from operator-entered notes |
| P1 | Customer privacy and data safety | App README says fictional data only; no production privacy/retention controls | Data classification, lawful-processing review, privacy notice, retention/deletion, backup and incident procedures |
| P1 | No automated test pipeline | Reviewed workflows are deployment workflows; no test workflow was evidenced in the inspected workflow directory | Automated syntax, unit and browser test jobs; test results attached to commits |
| P1 | No verified paying customer or outcome | No customer, payment, delivery or outcome evidence was present in reviewed project records | Customer-approved baseline, paid transaction evidence, delivery acceptance and post-use measurement |
| P2 | IP chain of title incomplete | Architecture and readiness docs specify IP evidence, but no completed asset-level assignment/licence register was verified in this audit | Register creators, dates, origins, licences, assignments, restrictions and ownership evidence |
| P2 | Founder-independence untested | Acceptance test is documented but not demonstrated | Independent operator completes onboarding, workflow, routine recovery, export/restore and escalation from runbooks |
| P2 | Multi-organisation isolation unimplemented | It is a future requirement; current browser-local prototype has no tenant boundary | Two-tenant positive and negative access tests across reads, writes, search, exports and administrative paths |

## 6. Deployment safety finding

The inspected GitHub Actions files have push filters restricted to the production branch and relevant paths. However, each file also declares `workflow_dispatch`. The deployment workflows should not be described as fully protected by the push-branch filter alone.

The production branch metadata returned `protected: false`; the development branch also returned `protected: false`. No deployment was triggered or attempted during this audit.

**Required safety improvement:** add a hard ref assertion to each deployment workflow so that manual dispatch from any non-production ref exits before credentials or deployment steps are used. Configure branch protection or repository rules separately. Validate the guard without deploying. Production remains untouched.

## 7. Testing evidence classification

The existing status records a synthetic in-memory interaction harness that passed opportunity creation, validation gating, initiative creation, approval/rejection, re-initialization, JSON export and reset.

That evidence is useful for application-logic confidence, but it is not a real browser test. The documented responsive review is CSS/source inspection, not a screenshot or Android device test.

No test result in this audit is promoted beyond its actual evidence class.

## 8. Recommended execution order

1. **Close the deployment safety gap** on the development copy of both deployment workflows: explicit production-ref guard, then verify the guard without deploying.
2. **Complete real browser QA** on the World Engine and Service Desk prototypes at desktop and mobile viewport sizes. Keep using synthetic data.
3. **Protect the branches** with suitable review and status-check rules; verify the settings.
4. **Resume the existing first-sale quotation-template gates** without redirecting the commercial programme: inspect deliverables and buyer flow, then seek approval before any listing activation, outreach, payment or other external action.
5. **Use the first verified buyer transaction** to establish the commercial evidence process: transaction, delivery, support effort, customer feedback and reconciliation.
6. **Validate one repeatable Service Desk workflow** with a real service business only after the applicable privacy/security gates and explicit customer-contact approval.
7. **Build backend, identity, tenant isolation and server-side audit** only against validated customer requirements and before real multi-user/customer data is introduced.
8. **Run the founder-independence test** and maintain the IP register and evidence room continuously.

## 9. Audit boundaries and next status

- No production files, branch refs, deployment settings or live services were changed.
- No money was spent.
- No customer or third party was contacted.
- No content was published.
- No customer data was entered.
- No deployment was run.
- Real browser QA remains unverified and is a blocker.
- The current repository state is not yet an independently operable, revenue-generating platform.

**Next recommended engineering task:** add and verify explicit production-ref guards to the two deployment workflows on this development branch, without running either deployment. The next product-validation task is genuine browser QA. The next commercial task remains the already-approved quotation-template first-sale path.


## 10. Safety remediation recorded after the baseline review

On 2026-12-07, both deployment workflow files were updated on this development branch:

- `.github/workflows/pages.yml`
- `.github/workflows/cloudflare-workers.yml`

Each now begins its deployment job with a shell guard that requires `GITHUB_REF` to equal `refs/heads/capital-king-small-business-mvp`. Any other ref exits with an error before checkout or deployment steps. The exact updated files were fetched again and the guard was confirmed present in both.

**Verification class:** source-level read-back only. No GitHub Actions run was triggered, no deployment was performed, and the guard has not yet been runtime-tested. This change does not alter the live site or Worker because it exists only on the isolated development branch.

The branch protection finding remains open. Workflow guards are not a substitute for repository branch protection, required reviews or restricted deployment-environment approvals.
