# Reusable Service Operations workflow contract

This contract defines the business state transitions that the Service Desk and future World Engine service modules must preserve.

## Enquiry
- States: Open, Closed.
- An enquiry may produce one or more quotations.
- Closing an enquiry does not imply that a quote was accepted, work was delivered or payment was received.

## Quotation
- States: Prepared, Accepted, Declined.
- New quotations start as Prepared.
- Acceptance must be recorded by an operator only after checking the customer's actual response. Store an evidence reference, actor and timestamp.
- Decline must be explicitly recorded; silence is not rejection.
- A Prepared or Declined quotation cannot create a job.
- An Accepted quotation can create at most one job.
- A quotation's value is not revenue.

## Job
- States: Scheduled, In progress, Completed, On hold.
- A job must reference an Accepted quotation.
- Job completion is not proof of payment.
- Delivery evidence and customer sign-off should be added before production use.

## Payment
- Each payment record must reference one job and include amount, date received, evidence/transaction reference, verifier and timestamp.
- Payment totals must not exceed the outstanding job balance unless a separately designed refund/credit process exists.
- Payment status is derived from recorded payments and job total: Unpaid, Partially paid, Paid.
- An operator-attested record is not independent bank/payment-provider verification.
- Production payment reconciliation must use trusted provider/bank evidence and a separate audit trail.
- Quoted value, invoiced value, payment received and reconciled revenue must be reported separately.

## Cross-cutting invariants
1. No job without an accepted quotation.
2. No duplicate job from the same quotation.
3. No payment record without a job, evidence reference and responsible verifier.
4. No overpayment beyond outstanding balance through the standard payment entry flow.
5. Never infer payment from a screenshot, chat message or unverified reference alone.
6. No external communication, publication, spending or account change without scoped authorization and required human approval.
7. Preserve the distinction between prototype/operator-attested data and independently verified production data.
