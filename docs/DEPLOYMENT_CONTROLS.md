# CAPITAL KING Deployment Controls

## Deployment boundaries

- Pull requests run validation only; they do not deploy.
- Staging deployment is manual and targets the separate Worker `makhosini-eng21-staging`.
- Production deployment is manual only and targets `makhosini-eng21`.
- Never run the production workflow as part of staging validation.
- Keep Cloudflare credentials in GitHub Actions secrets; never add their values to source, logs, artifacts, or pull-request text.

## Required GitHub configuration

Before enabling deployment workflows:

1. Add repository Actions secrets named `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`. Use a narrowly scoped Cloudflare API token with Workers Scripts edit permissions for the intended account. Do not paste secret values into issues, pull requests, or chat.
2. Create a GitHub Actions environment named `staging`. Add the same deployment secrets there if using environment-scoped secrets.
3. Create a GitHub Actions environment named `production` and configure required reviewers / deployment protection before any production run.
4. Protect `capital-king-small-business-mvp`: require pull requests, require the staging validation check, and disallow force pushes and branch deletion.
5. Confirm the Cloudflare staging Worker name and account before the first staging deployment.

## Current application scope

The Service Desk is a static browser prototype. It stores data in browser local storage and has no authentication, server-side database, or OpenAI API integration. A staging deployment does not make it production-ready or safe for real customer data.

## Release rule

A successful staging deployment is not authorization to deploy production. Production requires a separate explicit approval after staging acceptance, security review, and backup/rollback verification.
