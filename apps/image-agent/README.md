# CAPITAL KING Image Agent v1

Status: scaffolded on isolated feature branch; not deployed. No paid inference has been triggered.

## v1
- Authenticated POST /v1/images endpoint.
- GET /health and CORS preflight.
- Cloudflare Workers AI FLUX.1 schnell default adapter.
- Deterministic prompt quality layer, bounded parameters and no automatic retries.
- API token is a Worker secret; never commit it.

## Roadmap
1. D1 job ledger with tenant, request hash, provider/model, status, latency and usage metadata.
2. Private R2 storage with tenant-scoped object keys and authorized retrieval.
3. Agents SDK coordinator for conversational revisions, brand memory, durable jobs and approval gates.
4. Provider adapters behind model allowlists and cost preflight.
5. QA: image decode/dimensions, brief checklist, safety checks, duplicate detection and human review.
6. UI: prompt builder, reference uploads, gallery, revisions, export presets and audit history.

## Guardrails
No anonymous access, provider credentials in browser, hidden retries, automatic paid fallback, production deployment, or public exposure before rate limiting and cost accounting. Reference uploads require MIME/size validation before image-to-image is enabled.

## Known limitations
Aspect ratio is currently a prompt instruction only. No reference editing, persistent storage, gallery, automated visual QA, usage ledger or deployment is included yet.
