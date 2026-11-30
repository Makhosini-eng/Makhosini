# CAPITAL KING Deployment Controls

## Deployment boundaries

- Pull requests run validation only; they do not deploy.
- Staging deployment is manual and targets the separate Worker `makhosini-eng21-staging`.
- Production deployment is manual only and targets `makhosini-eng21`.
- Never run the production workflow as part of staging validation.
- Keep Cloudflare credentials in GitHub Actions secrets; never add their values to source, logs, artifacts, or pull-request text.

## Required GitHub configuration

Before enabling deployment workflows:

1. Create a GitHub Actions environment named `staging` and add environment-scoped secrets `CLOUDFLARE_STAGING_API_TOKEN` and `CLOUDFLARE_STAGING_ACCOUNT_ID`. Use a narrowly scoped Cloudflare API token with Workers Scripts edit permissions for the staging account/Worker only.
2. Create a GitHub Actions environment named `production` and configure required reviewers / deployment protection before any production run. Keep production credentials scoped to this environment.
3. Protect `capital-king-small-business-mvp`: require pull requests, require the staging validation check, and disallow force pushes and branch deletion.
4. Configure the `staging` environment with required reviewers if staging deployments should require human approval.
5. Confirm the Cloudflare staging account ID and Worker name before the first staging deployment. The staging workflow performs a Wrangler dry-run before deployment.
6. Do not reuse production credentials in the staging environment. Do not paste secret values into issues, pull requests, or chat.

## Current application scope

The Service Desk is a static browser prototype. It stores data in browser local storage and has no authentication, server-side database, or OpenAI API integration. A staging deployment does not make it production-ready or safe for real customer data.

## Release rule

A successful staging deployment is not authorization to deploy production. Production requires staging acceptance, security review, backup/rollback verification, and explicit release authorization.
