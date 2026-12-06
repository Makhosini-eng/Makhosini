# World Engine prototype test plan

## Static checks completed
- Inline JavaScript syntax parsed successfully.
- Source scan found no external script tags or direct network API calls.
- Local storage is used for prototype records.
- The source contains opportunity intake, human approval, impact and resource registers.

## Manual smoke tests still required
1. Open `world-engine/index.html` in a modern browser; confirm dashboard loads without external network access.
2. Capture a fictional opportunity and confirm counters and pipeline update.
3. Attempt initiative creation while the opportunity is New or Validating; confirm the workflow rejects it.
4. Mark the opportunity Validated; confirm only Validated opportunities appear in the initiative source selector.
5. Create an initiative and confirm the source opportunity advances to Designed.
6. Create two initiatives with the same display name, request approval for each, and approve only one; confirm only the initiative linked by its stable ID changes to Approved.
7. Submit generic approval requests; approve and reject separate requests and confirm decisions are one-way records.
8. Add a resource and impact record.
9. Refresh; confirm all registers persist.
10. Export JSON and inspect the records.
11. Reset and confirm all registers are empty.

## Service Desk workflow tests
1. Open `app/index.html` and load fictional sample data.
2. Confirm the sample quotation starts as Prepared and the acceptance action is available.
3. Create a new enquiry and quotation; confirm it is Prepared.
4. Attempt to create a job before acceptance; confirm the quote is not available in the job selector and the form rejects an invalid direct attempt.
5. Record acceptance with a fictional evidence reference and operator name; confirm status changes to Accepted.
6. Confirm the accepted quote becomes available for job creation.
7. Create a job and confirm a second job cannot be created from the same quote.
8. Record a payment with a fictional reference and operator; confirm received total and balance update.
9. Attempt to record more than the remaining balance; confirm it is rejected.
10. Confirm payment evidence reference and verifier are displayed in the job record.
11. Refresh and confirm quote status, job and payment records persist locally.
12. Export JSON and inspect that payment records are included.
13. Reset local data and confirm enquiries, quotes, jobs and payments are cleared.

## Security and usability checks
- Use synthetic data only.
- Confirm user-provided strings are HTML-escaped before insertion into HTML.
- Confirm no external scripts, analytics, network calls or third-party dependencies are loaded.
- Check keyboard navigation, visible focus, labels and mobile viewport layout.
- Confirm approval and payment UI clearly describes its simulated/manual nature.

## Not yet verified
No real browser interaction run, Android device test, automated end-to-end test, backend test, penetration test, privacy review, multi-user test, production deployment or customer pilot has been completed. A JavaScript syntax pass is not a substitute for these tests.


## Validation evidence recorded 6 December 2026

The application logic passed a synthetic in-memory interaction harness for opportunity creation, invalid initiative rejection, validated initiative creation, approval, rejection, re-initialization persistence, JSON export contents, and reset. This harness does not replace real-browser testing. Responsive CSS was inspected for the 760px breakpoint, viewport metadata, two-column metric collapse, and single-column main/form layouts. Real browser/mobile viewport testing remains outstanding.


## Automated browser QA harness added — 7 December 2026

Added `.github/scripts/browser-smoke.mjs` and the isolated test workflow `.github/workflows/browser-qa.yml`.

The workflow is restricted to pushes and pull requests targeting `capital-king/world-engine-prototype-2026-12`, plus manual test-only dispatch. It has read-only repository permissions and contains no deployment step.

The Playwright suite is designed to verify:
- World Engine and Service Desk page load at 1440px and 390px widths.
- No horizontal overflow at those viewports.
- No uncaught browser page errors.
- World Engine validation gate, initiative creation, approval and local persistence.
- Service Desk enquiry, quotation, acceptance, job creation, duplicate-job prevention, payment over-balance rejection, payment record and persistence.

**Current evidence status:** test files have been committed and fetched back from GitHub. No Actions run is visible for this branch yet, and the Playwright suite has not been executed in a real browser by this workflow. Do not report any of these checks as passed until an Actions run provides successful results.

The workflow downloads Playwright and Chromium in GitHub-hosted CI; no local paid service or production environment is required.
