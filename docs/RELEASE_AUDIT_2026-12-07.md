# WORLD ENGINE Release Audit — 2026-12-07

## Scope
Audit of the existing Revenue Hub + Service Desk integration branch. This is a development-branch record; it does not authorize or perform production deployment.

## Verified repository state
- Service Desk repository: `Makhosini-eng/Makhosini`
- Integration branch: `world-engine/revenue-hub-integration`
- Revenue Hub repository: `capitalempire41-del/capital-king-revenue-hub`
- Revenue Hub security branch: `world-engine/security-hardening-2026-12`
- Service Desk forwards `/api/*` requests through the `REVENUE_HUB_API` service binding and serves static assets through `ASSETS`.
- Revenue Hub implements Firebase ID-token verification, active tenant membership checks, role-based workspace permissions, revision-checked writes, and transactional audit-event persistence.
- Existing automated CI runs passed for both packages. Latest previously completed runs: Service Desk run 13 and Revenue Hub run 29.

## Repairs made to development deployment workflow
The workflow `.github/workflows/deploy-world-engine-development.yml` was corrected on the integration branch:
1. Pass the configured Firebase project ID into the generated development Wrangler config.
2. Replace `npm ci` with `npm install --ignore-scripts` because the Service Desk branch has no committed package lockfile.

Commits:
- `65d60de232c4ce64943450df2ce3efd04e18b8ea` — Firebase project ID propagation.
- `610ebad6700c8cafbfee440411b1904dcdd647c9` — lockfile-independent dependency install.

CI runs triggered by these commits were still in progress at audit time:
- https://github.com/Makhosini-eng/Makhosini/actions/runs/47793996761
- https://github.com/Makhosini-eng/Makhosini/actions/runs/47794065393

## Material release blockers
1. No evidence yet that the isolated development D1 database has been created.
2. No evidence yet that either development Worker has been deployed.
3. The Service Desk browser smoke test mocks `/api/v1/session` and `/api/v1/state`; it does not exercise the live Revenue Hub.
4. The Service Desk browser client sends same-origin requests without a Firebase bearer token. The Revenue Hub is configured with `AUTH_PROVIDER=firebase` and requires a verified Firebase ID token. No Firebase sign-in/token acquisition flow is present in the inspected Service Desk HTML.
5. The Revenue Hub configuration still contains the placeholder `FIREBASE_PROJECT_ID`; the development workflow requires a real project ID in protected GitHub repository variables.
6. Firebase authenticated end-to-end tests and cross-tenant denial tests have not been run against a live development D1 database.

## Release gates
Do not promote to production until all of the following are evidenced:
- A dedicated development D1 ID exists and is different from production database ID `ae4adb09-e574-4ddf-b126-5aec2340a3d2`.
- Both development Workers deploy successfully with the Service Desk service binding targeting the development Revenue Hub.
- Health, static asset, and API routing smoke tests pass.
- A real Firebase-authenticated session succeeds.
- A member without active tenant membership is denied.
- Cross-tenant reads and writes are denied.
- Audit rows are persisted atomically with successful workspace writes.
- Complete tests pass on the exact release commit.

## Production safety
The existing production Worker configuration and production D1 binding were not changed by this audit. No production deployment was initiated. No paid service or new external account commitment was made.


## Follow-up audit and regression protection — 2026-12-07

A second inspection found that the manual deployment workflow's Revenue Hub test step still contained two repository-incompatible commands:
- `npm ci` although the Revenue Hub branch has no `package-lock.json`.
- Python discovery pattern `test_*.py` although the actual file is `test/d1_schema_test.py`, which matches `*_test.py`.

Both were corrected:
- Revenue Hub dependency setup now uses `npm install --ignore-scripts`, matching the passing Revenue Hub CI job.
- Python tests now use `python -m unittest discover -s test -p '*_test.py'`.

The D1 re-resolution command was also checked and kept consistent with the jq `--arg name` variable on both the existing-database and newly-created-database paths.

A new Service Desk regression test, `tests/deployment-workflow.test.mjs`, checks the Revenue Hub install command, Python test discovery pattern, development database naming and production-D1 separation guard.

Commits:
- `54841dfde581e0998f02aa4b3a6ebbb5ad2bb427` — make isolated deployment test Revenue Hub without a lockfile.
- `0c1f12a23d004c30898874851d828f10bda50910` — fix D1 lookup jq argument.
- `c0129ab6f9f0d16e243e2145e4c712bc325b5e1b` — add deployment workflow regression tests.

CI:
- Service Desk run 47795590365 — completed successfully.
- Service Desk run 47795611059 — completed successfully.
- Service Desk run 47795726372 — regression-test run; verify its final conclusion before treating the new test as passed.

These CI jobs test the Service Desk package and its static workflow assertions. They do not execute the manual Cloudflare deployment workflow. Live D1 creation, Worker deployment, Firebase sign-in and tenant-isolation testing remain release blockers.
