interface Env { DB: D1Database; ASSETS: Fetcher; ACCESS_TEAM_DOMAIN?: string; ACCESS_AUD?: string; }
type Role = "owner" | "admin" | "agent" | "viewer";
type Identity = { email: string; sub: string };
type Membership = { tenant_id: string; role: Role; tenant_status: string };
type AccessJwk = JsonWebKey & { kid?: string; kty?: string };
const EMPTY = { enquiries: [], quotes: [], jobs: [] };
let jwksCache: { issuer: string; expires: number; keys: AccessJwk[] } | null = null;

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
}
function secure(response: Response): Response {
  const h = new Headers(response.headers);
  h.set("x-content-type-options", "nosniff"); h.set("referrer-policy", "strict-origin-when-cross-origin");
  h.set("x-frame-options", "DENY"); h.set("permissions-policy", "camera=(), microphone=(), geolocation=()");
  h.set("cache-control", "no-store");
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers: h });
}
function decodePart(value: string): Uint8Array {
  const s = value.replace(/-/g, "+").replace(/_/g, "/");
  const b = atob(s + "=".repeat((4 - s.length % 4) % 4));
  return Uint8Array.from(b, c => c.charCodeAt(0));
}
function decodeJson<T>(value: string): T { return JSON.parse(new TextDecoder().decode(decodePart(value))) as T; }
async function getJwks(issuer: string): Promise<AccessJwk[]> {
  if (jwksCache?.issuer === issuer && jwksCache.expires > Date.now()) return jwksCache.keys;
  const response = await fetch(issuer + "/cdn-cgi/access/certs", { headers: { accept: "application/json" } });
  if (!response.ok) throw new Error("Access signing keys unavailable");
  const body = await response.json() as { keys?: AccessJwk[] };
  if (!Array.isArray(body.keys) || !body.keys.length) throw new Error("Access signing keys invalid");
  jwksCache = { issuer, expires: Date.now() + 300000, keys: body.keys };
  return body.keys;
}
async function verifyIdentity(request: Request, env: Env): Promise<Identity | null> {
  const issuer = env.ACCESS_TEAM_DOMAIN?.replace(/\/$/, ""), audience = env.ACCESS_AUD;
  if (!issuer || !audience) throw new Error("AUTH_NOT_CONFIGURED");
  const token = request.headers.get("Cf-Access-Jwt-Assertion");
  if (!token) return null;
  const p = token.split(".");
  if (p.length !== 3) return null;
  try {
    const header = decodeJson<{ alg?: string; kid?: string }>(p[0]);
    const claims = decodeJson<{ iss?: string; aud?: string | string[]; exp?: number; nbf?: number; email?: string; sub?: string }>(p[1]);
    const now = Math.floor(Date.now() / 1000);
    if (header.alg !== "RS256" || !header.kid || claims.iss !== issuer || !claims.email || !claims.sub) return null;
    if (!claims.exp || claims.exp <= now - 30 || (claims.nbf && claims.nbf > now + 30)) return null;
    const aud = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
    if (!aud.includes(audience)) return null;
    const jwk = (await getJwks(issuer)).find(k => k.kid === header.kid && k.kty === "RSA");
    if (!jwk) return null;
    const key = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
    const ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, decodePart(p[2]), new TextEncoder().encode(p[0] + "." + p[1]));
    return ok ? { email: claims.email.trim().toLowerCase(), sub: claims.sub } : null;
  } catch { return null; }
}
async function authorize(request: Request, env: Env): Promise<{ identity: Identity; membership: Membership } | Response> {
  let identity: Identity | null;
  try { identity = await verifyIdentity(request, env); }
  catch (e) {
    if (e instanceof Error && e.message === "AUTH_NOT_CONFIGURED") return json({ error: "AUTH_NOT_CONFIGURED" }, 503);
    return json({ error: "AUTH_UNAVAILABLE" }, 503);
  }
  if (!identity) return json({ error: "UNAUTHENTICATED" }, 401);
  const rows = await env.DB.prepare("SELECT m.tenant_id, m.role, t.status AS tenant_status FROM sd_memberships m INNER JOIN sd_tenants t ON t.id=m.tenant_id WHERE m.email=?1 AND m.status='active' ORDER BY m.tenant_id").bind(identity.email).all<Membership>();
  const memberships = rows.results ?? [];
  if (!memberships.length) return json({ error: "TENANT_ACCESS_DENIED" }, 403);
  const requested = request.headers.get("X-Tenant-ID");
  const membership = requested ? memberships.find(m => m.tenant_id === requested) : memberships.length === 1 ? memberships[0] : undefined;
  if (!membership || membership.tenant_status !== "active") return json({ error: memberships.length > 1 && !requested ? "TENANT_SELECTION_REQUIRED" : "TENANT_ACCESS_DENIED" }, memberships.length > 1 && !requested ? 409 : 403);
  return { identity, membership };
}
function validState(v: unknown): v is { enquiries: unknown[]; quotes: unknown[]; jobs: unknown[] } {
  if (!v || typeof v !== "object") return false;
  const s = v as Record<string, unknown>;
  return Array.isArray(s.enquiries) && Array.isArray(s.quotes) && Array.isArray(s.jobs) && s.enquiries.length <= 1000 && s.quotes.length <= 1000 && s.jobs.length <= 1000;
}
async function api(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  if (url.pathname === "/api/health" && request.method === "GET") return json({ status: "ok", service: "capital-king-service-desk-staging", persistence: "d1" });
  if (url.pathname !== "/api/state") return json({ error: "NOT_FOUND" }, 404);
  if (!["GET", "PUT"].includes(request.method)) return json({ error: "METHOD_NOT_ALLOWED" }, 405);
  const auth = await authorize(request, env);
  if (auth instanceof Response) return auth;
  const { identity, membership } = auth;
  if (request.method === "GET") {
    const row = await env.DB.prepare("SELECT data_json, revision FROM sd_tenant_state WHERE tenant_id=?1").bind(membership.tenant_id).first<{ data_json: string; revision: number }>();
    let state: unknown = EMPTY;
    if (row) { try { state = JSON.parse(row.data_json); } catch { return json({ error: "STORED_STATE_INVALID" }, 500); } }
    return json({ state, revision: row?.revision ?? 0, tenantId: membership.tenant_id, role: membership.role });
  }
  if (!["owner", "admin", "agent"].includes(membership.role)) return json({ error: "ROLE_FORBIDDEN" }, 403);
  if (Number(request.headers.get("content-length") ?? "0") > 1000000) return json({ error: "PAYLOAD_TOO_LARGE" }, 413);
  let body: { state?: unknown; expectedRevision?: number };
  try { body = await request.json() as typeof body; } catch { return json({ error: "INVALID_JSON" }, 400); }
  if (!validState(body.state)) return json({ error: "INVALID_STATE_SHAPE" }, 400);
  if (!Number.isSafeInteger(body.expectedRevision) || (body.expectedRevision as number) < 0) return json({ error: "INVALID_REVISION" }, 400);
  const serialized = JSON.stringify(body.state);
  if (new TextEncoder().encode(serialized).byteLength > 1000000) return json({ error: "PAYLOAD_TOO_LARGE" }, 413);
  const nextRevision = (body.expectedRevision as number) + 1;
  const update = env.DB.prepare("INSERT INTO sd_tenant_state (tenant_id,data_json,revision,updated_at,updated_by) VALUES (?1,?2,1,datetime('now'),?3) ON CONFLICT(tenant_id) DO UPDATE SET data_json=excluded.data_json,revision=sd_tenant_state.revision+1,updated_at=datetime('now'),updated_by=excluded.updated_by WHERE sd_tenant_state.revision=?4").bind(membership.tenant_id, serialized, identity.email, body.expectedRevision);
  const audit = env.DB.prepare("INSERT INTO sd_audit_events (id,tenant_id,actor_email,actor_role,action,entity_type,entity_id,metadata_json,created_at) SELECT lower(hex(randomblob(16))),?1,?2,?3,'service_desk.state.updated','tenant_state',?1,json_object('revision',?4),datetime('now') WHERE changes()=1").bind(membership.tenant_id, identity.email, membership.role, nextRevision);
  const result = await env.DB.batch([update, audit]);
  if (Number(result[0]?.meta?.changes ?? 0) !== 1) return json({ error: "REVISION_CONFLICT", message: "Another user changed these records. Reload before retrying." }, 409);
  return json({ ok: true, revision: nextRevision });
}
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    let response: Response;
    if (new URL(request.url).pathname.startsWith("/api/")) {
      try { response = await api(request, env); } catch { response = json({ error: "INTERNAL_ERROR" }, 500); }
    } else response = await env.ASSETS.fetch(request);
    return secure(response);
  }
} satisfies ExportedHandler<Env>;
