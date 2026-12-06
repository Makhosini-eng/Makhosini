# CAPITAL KING Service Desk MVP

A free-first browser prototype for small service businesses: cleaning, lawn care, construction, maintenance and repairs.

## Run
1. Open `app/index.html` in a modern browser.
2. Select **Load sample data** to load fictional records.
3. Add an enquiry and prepare a quotation.
4. Record customer acceptance only after checking the customer's actual response. A short evidence reference and the responsible operator are required.
5. Create a job only from an accepted quotation.
6. Update job status and record payments only after checking reliable evidence that funds reached the business.
7. Generate the daily report and export JSON/CSV backups.

No package installation, API key, paid subscription or server is required for this local prototype.

## Implemented workflow
- Enquiry capture and status.
- Multi-line quotations with calculated ZAR totals.
- Explicit quote states: Prepared, Accepted or Declined.
- Human-recorded acceptance evidence reference, actor and timestamp.
- Job creation restricted to accepted quotations; duplicate job creation is blocked.
- Job status tracking.
- Operator-attested payment records with amount, date, evidence/transaction reference and verifier.
- Outstanding balance calculation and overpayment guard.
- Follow-up message drafts; no messages are sent.
- Daily report, JSON backup and jobs CSV export.
- Fictional sample data and local reset.

## Critical limitations
- Data is stored only in this browser's local storage. It does not sync between users or devices.
- Acceptance and payment records are manual operator attestations, not independent verification. There is no connection to a bank, payment processor or customer communication channel.
- There is no login, role-based access, encrypted server database, automated backup, server-side audit trail or tenant isolation.
- Use fictional data only. Do not enter real customer personal information, banking/payment credentials, identity numbers, passwords or confidential business records.
- Quote amounts and tax treatment require business-owner review. This prototype does not provide accounting or tax advice.
- This is not production-ready SaaS and must not be used as the sole source of truth for real customer payments or jobs.

## Before a real pilot
1. Add secure authentication and server-side authorization.
2. Add tenant-isolated database storage and immutable audit events.
3. Add backup/restore, retention and deletion controls.
4. Add privacy and lawful-processing documentation appropriate to each jurisdiction (including POPIA where applicable).
5. Add automated browser tests, accessibility checks and independent security review.
6. Integrate payments or messaging only with narrow approved scopes, explicit user consent and reconciliation controls.
7. Verify payments against trusted provider/bank records; never treat an operator-entered reference alone as proof of funds.

## Commercial acceptance gate
One real business must repeatedly complete the enquiry → quotation → accepted job → delivered work → verified payment workflow. Customer value, payment evidence, delivery and support effort must be documented before recurring revenue or scalability claims are made.
