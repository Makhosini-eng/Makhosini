# CAPITAL KING JARVIS — Service Operations Product Brief

**Status:** Proposed MVP specification  
**Product direction:** Service businesses and contractors  
**Commercial objective:** Build recurring revenue while maintaining the option of a future acquisition  
**Deployment rule:** Development branch only; no production changes or external customer actions.

## 1. Product thesis

Small service businesses lose revenue and time when enquiries, quotations, approvals, job delivery, payment confirmation and follow-up are spread across chats, spreadsheets and paper. JARVIS will provide one traceable workflow for that operating cycle.

The product must prove a measurable customer problem before expanding into a broad business operating system.

## 2. Initial customer profile

Start with owner-operated service businesses and small contractors that:
- Receive enquiries through phone, messaging or simple web forms.
- Prepare quotations repeatedly.
- Need to track customer approval and job status.
- Need a simple record of payment confirmation and completed work.
- Do not need a complex enterprise resource planning system.

Initial discovery segments: cleaning, maintenance, landscaping, repairs and facilities services. These are hypotheses to validate, not established demand claims.

## 3. MVP promise

**Every enquiry becomes a traceable job, from first contact to completed service and recorded payment status.**

The first release should be useful on Android browsers and desktop browsers. A native mobile app is not required for the MVP.

## 4. Core workflow

1. **Capture enquiry:** record customer contact details, service requested, location at the minimum necessary level, source and received date.
2. **Qualify lead:** assign owner, urgency and next action.
3. **Prepare quotation:** create a branded, numbered quotation from reusable line items and terms; export or print a customer-ready PDF.
4. **Record decision:** track draft, sent, accepted, declined or expired. Acceptance must be recorded by an authorised person.
5. **Create job:** create a job from an accepted quotation; assign status, owner, planned date and checklist.
6. **Record delivery:** capture completion status, notes and optional evidence with customer consent.
7. **Record payment status:** record amount, date, reference and verification status only when supported by a trusted confirmation. Do not process, hold or initiate payments in the MVP.
8. **Close and follow up:** mark the job complete, record customer feedback and schedule a follow-up task.
9. **Owner dashboard:** show open leads, quotations awaiting decisions, jobs in progress, overdue work, completed jobs and verified revenue records.

## 5. Roles and permissions

- **Business owner/admin:** configure business profile, users, templates and access; review financial and operational reports.
- **Staff/operator:** manage assigned leads, quotations and jobs within granted permissions.
- **Customer:** initially receives a PDF quotation and communicates through the business's existing channels. Customer portal access is deferred until the workflow is proven.

All consequential actions must be attributable to a user and timestamped.

## 6. Architecture alignment

Retain the existing CAPITAL KING foundation:
- **Control layer:** task intake, roles, approvals, priorities and run history.
- **Automation layer:** small, deterministic workflows for lead conversion, quotation generation, reminders and reporting.
- **Integration layer:** explicitly approved APIs/connectors, initially optional; read-only scopes first.
- **Delivery layer:** quotations, job summaries, customer-ready PDFs and owner reports.
- **Monitoring layer:** structured events, failures, retries, usage/cost limits and audit history.

Keep modules replaceable. Avoid premature microservices, paid AI dependencies and vendor lock-in. AI may assist with drafting or summarisation, but calculations, status transitions and payment verification must be deterministic and reviewable.

## 7. Safety, privacy and security requirements

- Use synthetic data in development and tests.
- Keep secrets out of source control and logs.
- Enforce authentication, role-based access and tenant isolation before any real customer data is introduced.
- Collect only information required to deliver the service.
- Do not store passwords, card data, banking credentials or identity documents.
- Do not infer that an invoice is paid from a message or an unverified screenshot.
- Require human approval before sending messages, publishing, changing customer records in external systems or taking financial actions.
- Provide export and deletion procedures appropriate to applicable privacy law.
- Record who performed sensitive actions and when.
- Back up data and document restoration before any production launch.

## 8. MVP acceptance tests

The MVP is not complete until automated tests demonstrate:
- A lead can be created, edited and assigned.
- A quotation can be generated with correct line totals, tax treatment where applicable, numbering and customer details.
- A quotation can be accepted or declined with an attributable audit event.
- An accepted quotation can create one job without duplicate creation.
- Job status transitions follow defined rules.
- Payment status remains unverified until an authorised person records verified evidence.
- Users cannot access another business tenant's records.
- Unauthorised roles cannot perform restricted actions.
- Failed operations are logged without exposing secrets or unnecessary personal data.
- Reports reconcile to underlying records.
- The workflow works at mobile viewport sizes.

## 9. Commercial validation gates

Do not assume willingness to pay. Validate with interviews and a small pilot:
- How many enquiries and quotations does the business handle each month?
- How much time is spent preparing and chasing quotations?
- How many quotations are lost or forgotten?
- How are jobs and payment confirmations tracked today?
- Which operational failure costs the business the most?
- Would the owner pay for the workflow after seeing it solve a real problem?

Record evidence, objections, current alternatives and actual paid pilot outcomes. A verbal expression of interest is not revenue.

## 10. Initial pricing experiments

No price is approved. Test simple alternatives only after demonstrating value:
- A one-time onboarding/setup fee.
- A monthly subscription for a defined number of users or jobs.
- A higher tier for multi-branch reporting or approved integrations.

Price against measurable time saved, reduced missed follow-ups and improved quotation control. Do not promise revenue increases.

## 11. Deferred scope

Do not include in the first MVP:
- Autonomous trading or investment decisions.
- Payroll, accounting ledger or tax filing.
- Payment processing, custody or automated transfers.
- AI-generated prices without human review.
- Public unattended messaging or posting.
- Native Android/iOS apps.
- Complex enterprise integrations.
- Multi-country tax logic before a target jurisdiction is selected.

## 12. Definition of a successful first pilot

One real business completes the full enquiry-to-job workflow repeatedly, staff can use it without founder intervention, records reconcile, the owner confirms measurable value, and the business makes a real payment for continued use.

**First operating rule:** one customer → one verified payment → one successful delivery → one recorded sale.
