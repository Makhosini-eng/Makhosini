# World Engine prototype test plan

## Manual smoke tests
1. Open `index.html` in a modern browser; confirm the dashboard loads without external network access.
2. Capture an opportunity with a fictional problem, beneficiary, evidence and proposed response.
3. Confirm the opportunity appears in the pipeline and the top-level counters update.
4. Change its status and verify the status persists after refreshing the page.
5. Create an initiative linked to that opportunity; confirm the opportunity moves to Designed.
6. Request initiative approval; confirm it appears in the human approval queue.
7. Approve and reject separate test requests; confirm decisions are recorded and the approved initiative updates.
8. Add a resource record and an impact record with a fictional evidence source.
9. Export the JSON backup and confirm it contains the test records.
10. Reset local data and confirm all counters and lists return to zero.

## Security and usability checks
- Use only synthetic records.
- Confirm text is rendered with HTML escaping.
- Confirm no external scripts, analytics, network calls or third-party dependencies are loaded.
- Check keyboard focus, labels and responsive layout on a narrow mobile viewport.
- Confirm the UI states that approval is simulated and no external action is performed.

## Not yet verified
No automated browser test, server-side test, penetration test, privacy review, production deployment or multi-user test has been performed as part of this prototype commit.
