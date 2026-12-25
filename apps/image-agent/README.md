# CAPITAL KING Image Agent v1

**Deployment:** isolated Cloudflare staging Worker. **Production:** not deployed.

## User interface
The Worker serves a lightweight Image Studio at `/`. The user enters a private API token, writes a brief, chooses a visual style, model and image dimensions, then generates and downloads the result.

## Models
- **Quality:** `@cf/black-forest-labs/flux-2-klein-4b` — supports width/height, seed and up to four image references at the model API level. The current UI exposes text-to-image only.
- **Draft:** `@cf/black-forest-labs/flux-1-schnell` — lower-cost text-to-image. Model-specific controls are intentionally limited.

The Worker uses a deterministic prompt-enhancement layer, bounded dimensions, a single generation attempt, private R2 storage and a D1 job ledger.

## Infrastructure
- Worker: `capital-king-image-agent-staging`
- D1: `capital-king-image-agent-staging-db`
- R2: `capital-king-image-agent-staging-assets`
- Secret: `API_TOKEN` (never committed to Git)
- Workers AI binding: `AI`

## Security
All `/api/*` routes require a 256-bit bearer token. The UI itself is public on the workers.dev hostname, but generation, job history and image retrieval are token-protected. Do not share the token. Rotate it if exposed. No provider credentials are sent to the browser. No automatic retry or fallback model is enabled.

## Quality and cost
Cloudflare's official pricing currently lists FLUX.2 Klein 4B at $0.001146 per first megapixel and $0.001146 per subsequent MP. Workers AI has a 10,000-neuron daily free allocation; usage beyond the free allocation on Workers Paid is charged at $0.011 per 1,000 neurons. Verify current account plan and usage before sustained generation. A generated image is not automatically judged to meet its brief; human review is still required.

## Current limitations
- No automated visual quality or safety scoring.
- No reference-image upload in the UI yet.
- No multi-tenant identity system, rate-limit/quota enforcement or public-user onboarding.
- No content moderation service.
- No image-edit/revision workflow in the UI.
- Browser-level live verification remains outstanding if Cloudflare login is required to reach the workers.dev hostname.

## Local checks
Run `node --check apps/image-agent/src/index.js` and `node --test apps/image-agent/test/*.test.js`.
