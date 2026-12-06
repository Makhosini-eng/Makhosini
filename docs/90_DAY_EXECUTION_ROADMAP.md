# CAPITAL KING JARVIS — 90-Day Execution Roadmap

**Scope:** Service operations MVP  
**Environment:** Isolated development branch and staging only  
**Cost policy:** Free-first; no paid subscriptions or production changes without specific approval.

## Days 1–10: Evidence and scope
- Confirm the initial service-business segment.
- Conduct structured discovery with business owners; no outreach without approval.
- Map the current enquiry-to-payment-confirmation workflow.
- Identify the single most expensive or error-prone bottleneck.
- Finalise data fields, user roles, permission matrix and acceptance criteria.
- Audit existing quotation template and existing integrations before reusing them.

**Exit gate:** a clearly evidenced problem and an agreed MVP scope.

## Days 11–25: Foundation
- Select a minimal stack based on repository contents and user constraints.
- Add a local/staging application skeleton.
- Implement authentication and tenant-aware data model before real customer records.
- Add synthetic test fixtures, schema validation and audit events.
- Establish automated tests and dependency review.

**Exit gate:** reproducible local build, passing baseline tests and no production dependency.

## Days 26–45: Core workflow
- Implement lead capture and assignment.
- Implement quotation calculation and PDF output.
- Implement approval and quotation status history.
- Implement job creation and controlled status transitions.
- Add payment-status recording with explicit human verification.
- Add role and tenant isolation tests.

**Exit gate:** full synthetic enquiry-to-job workflow passes acceptance tests.

## Days 46–60: Owner value
- Implement operational dashboard and reconciliation checks.
- Add follow-up task queue and failure handling.
- Test Android browser layouts and accessibility.
- Measure task completion time and workflow failure rates.
- Prepare demo data and a pilot operating guide.

**Exit gate:** a business owner can complete the workflow in a supervised demo.

## Days 61–75: Controlled pilot preparation
- Validate privacy, contract, support and data-retention requirements.
- Obtain explicit approval before contacting pilot businesses or using real data.
- Run a limited pilot only after security and recovery checks.
- Capture baseline and post-use metrics.
- Do not automate external messaging or payments.

**Exit gate:** pilot evidence is complete and customer value is measurable.

## Days 76–90: Revenue and diligence
- Offer a paid continuation only after the pilot value is demonstrated and terms are approved.
- Record actual payment and successful delivery.
- Measure repeat use, support effort and gross margin.
- Complete IP, dependency, security and architecture documentation.
- Decide whether to improve, narrow, pause or expand based on evidence.

**Exit gate:** real customer payment, verified delivery, repeatable workflow and a documented next investment decision.

## Operating dashboard

Every week report:
1. Work completed and links to evidence.
2. Tests run, pass/fail counts and unresolved defects.
3. Customer discovery evidence and objections.
4. Workflow completion and reliability.
5. Actual collected revenue, refunds and costs.
6. Security, privacy and dependency risks.
7. Decisions needed from the owner.

A roadmap milestone is not complete because code was written. It is complete only when its exit evidence is verified.
