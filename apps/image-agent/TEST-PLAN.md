# Image Agent v1 acceptance tests

- [ ] Health endpoint returns safe metadata only.
- [ ] Unknown route returns 404.
- [ ] Missing or incorrect bearer token returns 401.
- [ ] Invalid JSON, missing prompt and overlong prompt return 400.
- [ ] Unsupported style or aspect ratio returns 400.
- [ ] Steps outside 1–8 and invalid seed return 400.
- [ ] Valid request invokes the fixed allowlisted model once.
- [ ] Provider error returns 502 with no automatic retry.
- [ ] CORS permits only configured origin.
- [ ] Current model availability and price checked before live inference.
- [ ] API_TOKEN and ALLOWED_ORIGIN configured securely.
- [ ] Rate limiting, idempotency, D1 job ledger and private R2 added before public use.
- [ ] Staging tests pass before deployment; production deployment needs explicit approval.

Known limitations: ratio is prompt guidance only; no reference editing, persistence, gallery, automated visual QA, job ledger or usage accounting.
