# Private Inventory Management System

Mobile-first inventory application using Cloudflare Workers, Cloudflare Access and D1 for identity/authorization, with Google Apps Script and Google Sheets for inventory records.

## Architecture
1. Cloudflare Access authenticates the user and injects a signed JWT.
2. The Worker verifies the JWT signature, issuer, audience and expiry.
3. The Worker resolves email membership and role in D1. Browser-supplied tenant IDs and roles are ignored.
4. The Worker signs each server-to-server request to Apps Script using HMAC-SHA256.
5. Apps Script verifies the timestamp, nonce, signature and configured tenant before accessing Sheets.
6. Apps Script uses LockService, an idempotency journal, movement history and an audit log.
7. D1 records a second audit event for successful write requests.

## Files
- public/index.html: responsive user interface
- public/manifest.webmanifest and public/inventory-icon.svg: PWA metadata and icon
- public/sw.js: static-shell cache only
- worker/index.js: Access JWT verification, membership checks, authorization and signed Apps Script calls
- gas/Code.gs: Google Sheets inventory backend
- migrations/0001_identity_audit.sql and migrations/0002_app_password_sessions.sql: D1 identity, audit, lockout and session schemas
- tests/security.test.mjs: static source-contract tests
- package.json: Node test command
- wrangler.example.jsonc: staging-only configuration template

## Roles
- owner: all operations
- admin: all inventory operations and archiving
- operator: read, create/edit and record movements; cannot archive
- viewer: read-only

Memberships are provisioned in D1 by an administrator. Never expose membership administration through an unauthenticated route.

## Google Apps Script setup
1. Create a private Google Spreadsheet for this inventory workspace.
2. Create a spreadsheet-bound Apps Script project and add gas/Code.gs.
3. Run setupInventory() manually as the spreadsheet owner. Enter the exact tenant ID provisioned in D1, create the inventory passphrase (minimum 12 characters), and enter the alert email. The passphrase is stored in Configuration as a salted PBKDF2-HMAC-SHA256 hash; plaintext is not stored.
4. In Apps Script Project Settings > Script Properties, set INVENTORY_HMAC_SECRET to a cryptographically random secret of at least 32 characters. To rotate the inventory passphrase, run resetInventoryPassword() as the spreadsheet owner and revoke that tenant's existing app sessions in D1 with DELETE FROM app_sessions WHERE tenant_id='YOUR_TENANT_UUID';.
5. Deploy as a Web App executing as the spreadsheet owner. The URL can be reachable publicly, but inventory operations require a valid Worker HMAC, fresh timestamp and unused nonce.
6. Run authorizeEmailAlerts() once in the Apps Script editor and approve the MailApp permission.
7. Store the deployment URL as Worker secret GAS_WEB_APP_URL and the same HMAC value as Worker secret GAS_HMAC_SECRET.

## Cloudflare staging setup
1. Verify the Cloudflare account and the exact D1 ID for capital-king-dev. Do not attach production databases.
2. Create or verify a dedicated staging Worker named capital-king-inventory-staging.
3. Create a Cloudflare Access self-hosted application for the entire staging hostname (including all API paths), allow only the intended identity provider/users, and configure its JWT audience.
4. Apply migrations/0001_identity_audit.sql and migrations/0002_app_password_sessions.sql to the verified development database.
5. Provision a tenant and memberships using actual Access email addresses. Example SQL (replace all placeholders):
   INSERT INTO tenants (id,name) VALUES ('YOUR_TENANT_UUID','Your business');
   INSERT INTO memberships (tenant_id,email,role,status) VALUES ('YOUR_TENANT_UUID','OWNER_EMAIL','owner','active');
   INSERT INTO memberships (tenant_id,email,role,status) VALUES ('YOUR_TENANT_UUID','OPERATOR_EMAIL','operator','active');
   Run this only against the verified development D1 database. Membership administration must be performed by an administrator, not the public app.
6. Configure Worker secrets GAS_WEB_APP_URL and GAS_HMAC_SECRET. Configure APP_ORIGIN, ACCESS_TEAM_DOMAIN and ACCESS_AUD in the Worker environment.
7. Populate the staging config with the verified D1 ID and staging hostname. Do not deploy until the values and Access policy have been checked.

## Reliability and limitations
- The Google Sheet is the inventory system of record. Each row is scoped by tenant ID; use a separate spreadsheet and Apps Script deployment per tenant.
- Google Sheets does not provide SQL transactions. LockService serializes script writes; the Idempotency journal prevents retries from applying the same request twice. A PROCESSING journal row after an interrupted execution requires administrator reconciliation before a new request ID is used.
- Stock changes only through validated movements. Product metadata edits preserve stock. Negative stock is rejected.
- User-supplied strings that begin with spreadsheet formula characters are escaped as literal text before being written to Sheets.
- Low-stock email is triggered when stock crosses from above the minimum to at/below a positive minimum. The alert flag resets after stock recovers above the minimum. If email delivery fails, the flag is reset and the next stock event retries the notification.
- The PWA caches only its static shell. Authenticated API responses, identity endpoints and user data are not cached.
- Camera scanning requires HTTPS and browser permission. BarcodeDetector support varies; manual code entry remains available.
- Authentication requires both Cloudflare Access identity verification and the inventory passphrase stored as a salted PBKDF2-HMAC-SHA256 hash in Configuration. Five incorrect inventory passphrases lock that email identity for 15 minutes; the counter resets after the lock expires. The app session is an HttpOnly, Secure, SameSite=Strict cookie valid for six hours.
- PWA installation support varies by browser. The manifest includes an SVG icon; verify installability on the target Android browser.

## Acceptance checklist
- [ ] Valid Access JWT accepted; missing, expired, wrong-audience and invalid-signature JWT rejected.
- [ ] Five failed inventory passphrase attempts lock the identity for 15 minutes; expired lockouts reset.
- [ ] App sessions are HttpOnly, Secure, expire after six hours and are revoked on logout.
- [ ] Unknown and suspended memberships denied.
- [ ] Viewer cannot write; operator cannot archive; admin/owner can archive.
- [ ] Client-supplied tenant ID and role ignored.
- [ ] Cross-tenant record lookup denied.
- [ ] Stock never becomes negative; quantities are positive integers.
- [ ] Minimum zero does not trigger a low-stock alert.
- [ ] Duplicate request ID does not duplicate a movement.
- [ ] Product metadata edits never change stock.
- [ ] Concurrent writes serialize.
- [ ] Audit events contain actor, role, action, entity, request ID and timestamp.
- [ ] Low-stock alert fires once per downward crossing and can fire again after stock recovery and a new crossing.
- [ ] API and Access responses are not cached.
- [ ] Manual code entry works if BarcodeDetector is unavailable.

## Source checks
From the inventory directory, run npm test with Node.js 20 or later. These are static source-contract tests; they do not replace live Cloudflare Access, D1, Apps Script or concurrency acceptance tests.

## Suggested staging commands
Run these only after the staging database ID, Access audience, Apps Script URL and secrets have been verified and deployment has been separately approved.

1. Copy wrangler.example.jsonc to wrangler.jsonc and replace the placeholder D1 ID and staging values.
2. From the inventory directory, apply the migration with: npx wrangler d1 migrations apply capital-king-dev --remote.
3. Add the Worker secrets individually: npx wrangler secret put GAS_WEB_APP_URL and npx wrangler secret put GAS_HMAC_SECRET.
4. Deploy the staging Worker with: npx wrangler deploy.
5. Verify Access login, membership denial, role boundaries and inventory acceptance tests before entering real stock.

## Verification and deployment status

- **Implemented in source:** mobile-first PWA shell, product/supplier screens, stock movement workflow, sale classification, reports, camera scanning with manual fallback, Cloudflare Access JWT verification, D1 membership/role checks, second-factor inventory password, five-attempt/15-minute lockout, HttpOnly sessions, HMAC-signed Apps Script requests, tenant-scoped Sheets access, write locking, idempotency journal, audit records and low-stock email handling.
- **Test suite authored:** static source-contract tests are in tests/security.test.mjs. They have not yet been executed.
- **Not yet verified:** JavaScript syntax/build, Cloudflare JWT against the actual Access application, D1 migration execution, Google Apps Script authorization/deployment, HMAC round-trip, spreadsheet formula behavior, concurrent stock movements, real email delivery, camera permissions and Android PWA installation.
- **Not deployed:** no Worker has been deployed, no D1 database has been bound or migrated, no Apps Script web app has been published, and no production resources or records have been changed.

Source files are committed to the development branch only. Treat this as a development build, not a production-ready release.
