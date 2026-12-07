# Security policy

## Service Desk staging controls
- Cloudflare Access JWTs are verified in the Worker using RS256 and Cloudflare's published JWKS.
- Issuer, audience, expiry, and not-before claims are checked.
- Unsigned identity headers are not trusted.
- Each request must resolve an active tenant membership in D1.
- All reads and writes are scoped to the resolved tenant ID.
- Role checks are server-side: owner/admin/agent may write; viewer is read-only.
- Tenant-state mutations use optimistic revision checks and persist the audit event in the same D1 batch.
- State payloads are bounded and validated; responses are non-cacheable and include baseline browser security headers.

## Reporting
Do not disclose customer records, access tokens, or credentials in an issue. Report security concerns privately to the repository owner.
