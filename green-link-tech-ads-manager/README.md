# GREEN LINK TECH Campaign Desk

A free-first, browser-local campaign and lead management MVP for GREEN LINK TECH.

## Current scope

- Campaign planning and manual status tracking
- Manual budget, verified-spend, click and enquiry fields
- Lead pipeline: New → Contacted → Qualified → Quoted → Won/Lost
- Search and stage/status filters
- CSV export for leads and JSON export for all workspace records
- Responsive dashboard for desktop and mobile
- No third-party dependencies or paid services

## Run locally

Open `index.html` directly in a modern browser, or use the VS Code Live Server extension.

## Browser regression tests

Requires Node.js 22+ and npm. From this directory run:

```
npm install
npx playwright install chromium
npm run test:e2e
```

The Playwright suite covers campaign and lead CRUD, browser persistence, filters, escaped user content, spreadsheet-formula-safe CSV export, JSON export MIME type, and mobile page overflow. GitHub Actions runs the suite on pull requests and pushes to the development branch. A green CI run is required before calling these browser checks passed.

## Important limitations

This is a **local prototype**, not a production CRM or advertising platform.

- Data is stored in browser `localStorage` on the current device/browser profile.
- There is no shared database, authentication, role-based access, audit log, server backup or encryption layer.
- There are no Meta Ads or Google Ads API connections.
- The application does not publish campaigns, spend money, send email/WhatsApp, or transmit website form submissions.
- Do not store sensitive personal information, passwords, API keys, payment data or confidential customer records.
- Metrics are manually entered and are not independently verified by this app.

## Before production

1. Select and configure a secure backend/database with tenant isolation.
2. Add authentication, authorization, audit events, retention and backup controls.
3. Add consent-aware lead intake and privacy notice.
4. Add server-side validation, rate limiting, spam protection and secure integrations.
5. Connect ad platforms only through server-side OAuth/token handling and explicit approval gates.
6. Test data export/deletion, access boundaries, idempotency and recovery.
7. Verify website enquiry delivery end-to-end before directing paid traffic.

## Project status

- UI and local CRUD: implemented in this branch.
- Browser-level QA: GitHub Actions run #21 passed 11 Playwright tests with 1 expected desktop-only skip on 27 December 2026. This verifies the browser-local prototype only.
- Secure backend / multi-user support: not implemented.
- Ad platform integrations: not implemented.
- Deployment / publishing: not performed.

Branch: `feat/green-link-tech-ads-manager-mvp`
