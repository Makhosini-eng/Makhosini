const encoder = new TextEncoder();
const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "x-content-type-options": "nosniff",
    "referrer-policy": "no-referrer",
    "content-security-policy": "default-src 'none'; frame-ancestors 'none'",
  },
});
const fail = (status, code) => json({ error: code }, status);
const now = () => new Date().toISOString();
const id = () => crypto.randomUUID();

function decodeBase64Url(value) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - normalized.length % 4) % 4);
  return Uint8Array.from(atob(padded), (c) => c.charCodeAt(0));
}
function decodeJsonPart(value) {
  return JSON.parse(new TextDecoder().decode(decodeBase64Url(value)));
}

const jwksCache = new Map();
async function getJwks(teamDomain, forceRefresh = false) {
  const cached = jwksCache.get(teamDomain);
  if (!forceRefresh && cached && Date.now() < cached.expiresAt) return cached.keys;
  const domain = teamDomain.replace(/^https?:\/\//, "").replace(/\/$/, "");
  const response = await fetch(`https://${domain}/cdn-cgi/access/certs`, {
    headers: { accept: "application/json" },
    cf: { cacheTtl: 300, cacheEverything: true },
  });
  if (!response.ok) throw new Error("jwks_unavailable");
  const data = await response.json();
  if (!Array.isArray(data.keys)) throw new Error("jwks_invalid");
  jwksCache.set(teamDomain, { keys: data.keys, expiresAt: Date.now() + 5 * 60 * 1000 });
  return data.keys;
}

export async function verifyAccessJwt(token, env, currentTime = Math.floor(Date.now() / 1000)) {
  if (!token || !env.ACCESS_TEAM_DOMAIN || !env.ACCESS_AUD) throw new Error("access_not_configured");
  const parts = token.split(".");
  if (parts.length !== 3) throw new Error("invalid_token");
  const header = decodeJsonPart(parts[0]);
  const claims = decodeJsonPart(parts[1]);
  if (header.alg !== "RS256" || typeof header.kid !== "string") throw new Error("invalid_token_header");
  if (!claims || typeof claims !== "object") throw new Error("invalid_claims");
  const teamDomain = env.ACCESS_TEAM_DOMAIN.replace(/^https?:\/\//, "").replace(/\/$/, "");
  const expectedIssuer = env.ACCESS_ISSUER || `https://${teamDomain}`;
  if (claims.iss !== expectedIssuer) throw new Error("invalid_issuer");
  const aud = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
  if (!aud.includes(env.ACCESS_AUD)) throw new Error("invalid_audience");
  if (!Number.isFinite(claims.exp) || claims.exp <= currentTime) throw new Error("expired_token");
  if (claims.nbf !== undefined && (!Number.isFinite(claims.nbf) || claims.nbf > currentTime + 60)) throw new Error("token_not_yet_valid");
  if (typeof claims.email !== "string" || !claims.email.includes("@")) throw new Error("email_claim_missing");
  let keys = await getJwks(teamDomain);
  let jwk = keys.find((key) => key.kid === header.kid && key.kty === "RSA" && key.use === "sig");
  if (!jwk) {
    keys = await getJwks(teamDomain, true);
    jwk = keys.find((key) => key.kid === header.kid && key.kty === "RSA" && key.use === "sig");
  }
  if (!jwk) throw new Error("signing_key_not_found");
  const publicKey = await crypto.subtle.importKey(
    "jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"],
  );
  const signature = decodeBase64Url(parts[2]);
  const signed = encoder.encode(`${parts[0]}.${parts[1]}`);
  const valid = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", publicKey, signature, signed);
  if (!valid) throw new Error("invalid_signature");
  return { email: claims.email.trim().toLowerCase(), subject: claims.sub || null };
}

async function authenticate(request, env) {
  const token = request.headers.get("cf-access-jwt-assertion");
  let identity;
  try { identity = await verifyAccessJwt(token, env); }
  catch { return { error: fail(401, "authentication_required") }; }
  if (!env.DB) return { error: fail(503, "database_unavailable") };
  const membership = await env.DB.prepare(
    `SELECT t.id AS tenant_id, t.status AS tenant_status,
            m.role AS role, m.status AS membership_status
       FROM sdv2_tenants t
       JOIN sdv2_memberships m ON m.tenant_id = t.id
      WHERE lower(m.email) = ? LIMIT 2`,
  ).bind(identity.email).all();
  if (!membership.success || membership.results.length !== 1) return { error: fail(403, "membership_not_found") };
  const row = membership.results[0];
  if (row.tenant_status !== "active" || row.membership_status !== "active") return { error: fail(403, "membership_inactive") };
  if (!["owner", "admin", "staff", "viewer"].includes(row.role)) return { error: fail(403, "role_invalid") };
  return { identity, tenant: row };
}

function canWrite(role) { return ["owner", "admin", "staff"].includes(role); }
function canAdmin(role) { return ["owner", "admin"].includes(role); }
function safeText(value, max, required = false) {
  if (typeof value !== "string") return required ? null : "";
  const text = value.trim();
  if (required && !text) return null;
  if (text.length > max) return null;
  return text;
}
async function bodyJson(request) {
  const length = Number(request.headers.get("content-length") || 0);
  if (length > 16384) throw new Error("body_too_large");
  const body = await request.json();
  if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error("invalid_body");
  return body;
}
function requestId(request) {
  const key = request.headers.get("idempotency-key");
  if (!key || !/^[A-Za-z0-9._:-]{8,100}$/.test(key)) return null;
  return key;
}
async function audit(env, tenant, identity, request, action, entityType, entityId, details = {}) {
  const rid = requestId(request);
  if (!rid) throw new Error("idempotency_key_required");
  return env.DB.prepare(
    `INSERT INTO sdv2_audit_events
      (id, tenant_id, actor_email, actor_role, action, entity_type, entity_id, request_id, outcome, details_json, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'success', ?, ?)`,
  ).bind(id(), tenant.tenant_id, identity.email, tenant.role, action, entityType, entityId, rid,
    JSON.stringify(details), now());
}
async function listRows(env, table, tenantId) {
  const allowed = { enquiries: "sdv2_enquiries", quotes: "sdv2_quotes", jobs: "sdv2_jobs" };
  const name = allowed[table];
  const result = await env.DB.prepare(`SELECT * FROM ${name} WHERE tenant_id = ? ORDER BY created_at DESC LIMIT 500`)
    .bind(tenantId).all();
  if (!result.success) throw new Error("database_read_failed");
  return result.results;
}

async function routeApi(request, env, auth, url) {
  const { identity, tenant } = auth;
  const method = request.method.toUpperCase();
  const path = url.pathname.replace(/\/$/, "") || "/";
  if (path === "/api/me" && method === "GET") {
    return json({ email: identity.email, role: tenant.role });
  }
  if (["/api/enquiries", "/api/quotes", "/api/jobs"].includes(path) && method === "GET") {
    const table = path.split("/").pop();
    return json({ items: await listRows(env, table, tenant.tenant_id) });
  }
  if (method === "POST" && path === "/api/enquiries") {
    if (!canWrite(tenant.role)) return fail(403, "permission_denied");
    let body; try { body = await bodyJson(request); } catch { return fail(400, "invalid_request_body"); }
    const customer = safeText(body.customer, 120, true);
    const phone = safeText(body.phone, 40);
    const service = safeText(body.service, 120, true);
    const details = safeText(body.details, 2000);
    if (!customer || !service || details === null || phone === null) return fail(422, "validation_failed");
    const entityId = id();
    const created = now();
    try {
      await env.DB.batch([
        env.DB.prepare(`INSERT INTO sdv2_enquiries (id, tenant_id, customer, phone, service, details, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, 'open', ?, ?)`)
          .bind(entityId, tenant.tenant_id, customer, phone, service, details, created, created),
        await audit(env, tenant, identity, request, "enquiry.created", "enquiry", entityId),
      ]);
    } catch (error) { return fail(error.message === "idempotency_key_required" ? 400 : 409, error.message === "idempotency_key_required" ? "idempotency_key_required" : "write_conflict"); }
    return json({ id: entityId, status: "open" }, 201);
  }
  if (method === "POST" && path === "/api/quotes") {
    if (!canWrite(tenant.role)) return fail(403, "permission_denied");
    let body; try { body = await bodyJson(request); } catch { return fail(400, "invalid_request_body"); }
    const enquiryId = safeText(body.enquiryId, 80, true);
    const title = safeText(body.title, 160, true);
    const lines = Array.isArray(body.lines) ? body.lines : null;
    if (!enquiryId || !title || !lines || lines.length < 1 || lines.length > 30) return fail(422, "validation_failed");
    const normalized = [];
    let totalCents = 0;
    for (const line of lines) {
      const description = safeText(line?.description, 200, true);
      const quantity = Number(line?.quantity);
      const unitCents = Number(line?.unitCents);
      if (!description || !Number.isInteger(quantity) || quantity < 1 || quantity > 10000 || !Number.isInteger(unitCents) || unitCents < 0 || unitCents > 100000000) return fail(422, "validation_failed");
      totalCents += quantity * unitCents;
      if (!Number.isSafeInteger(totalCents) || totalCents > 100000000000) return fail(422, "total_out_of_range");
      normalized.push({ description, quantity, unitCents });
    }
    const enquiry = await env.DB.prepare("SELECT id FROM sdv2_enquiries WHERE id = ? AND tenant_id = ?")
      .bind(enquiryId, tenant.tenant_id).first();
    if (!enquiry) return fail(404, "enquiry_not_found");
    const entityId = id(); const created = now();
    try {
      await env.DB.batch([
        env.DB.prepare(`INSERT INTO sdv2_quotes (id, tenant_id, enquiry_id, title, lines_json, total_cents, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, 'draft', ?, ?)`)
          .bind(entityId, tenant.tenant_id, enquiryId, title, JSON.stringify(normalized), totalCents, created, created),
        await audit(env, tenant, identity, request, "quote.created", "quote", entityId, { totalCents }),
      ]);
    } catch (error) { return fail(error.message === "idempotency_key_required" ? 400 : 409, error.message === "idempotency_key_required" ? "idempotency_key_required" : "write_conflict"); }
    return json({ id: entityId, status: "draft", totalCents }, 201);
  }
  const quoteStatus = path.match(/^\/api\/quotes\/([A-Za-z0-9_-]+)\/status$/);
  if (method === "PATCH" && quoteStatus) {
    if (!canWrite(tenant.role)) return fail(403, "permission_denied");
    let body; try { body = await bodyJson(request); } catch { return fail(400, "invalid_request_body"); }
    if (!["accepted", "rejected"].includes(body.status)) return fail(422, "invalid_status");
    const q = await env.DB.prepare("SELECT id, status FROM sdv2_quotes WHERE id = ? AND tenant_id = ?")
      .bind(quoteStatus[1], tenant.tenant_id).first();
    if (!q) return fail(404, "quote_not_found");
    if (q.status !== "draft") return fail(409, "invalid_state_transition");
    try {
      await env.DB.batch([
        env.DB.prepare("UPDATE sdv2_quotes SET status = ?, updated_at = ? WHERE id = ? AND tenant_id = ? AND status = 'draft'")
          .bind(body.status, now(), q.id, tenant.tenant_id),
        await audit(env, tenant, identity, request, `quote.${body.status}`, "quote", q.id),
      ]);
    } catch (error) { return fail(error.message === "idempotency_key_required" ? 400 : 409, error.message === "idempotency_key_required" ? "idempotency_key_required" : "write_conflict"); }
    return json({ id: q.id, status: body.status });
  }
  if (method === "POST" && path === "/api/jobs") {
    if (!canWrite(tenant.role)) return fail(403, "permission_denied");
    let body; try { body = await bodyJson(request); } catch { return fail(400, "invalid_request_body"); }
    const quoteId = safeText(body.quoteId, 80, true);
    const dueDate = body.dueDate === "" || body.dueDate == null ? null : safeText(body.dueDate, 10, true);
    if (!quoteId || dueDate === null && body.dueDate != null && body.dueDate !== "") return fail(422, "validation_failed");
    if (dueDate && !/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) return fail(422, "invalid_due_date");
    const quote = await env.DB.prepare("SELECT id, status FROM sdv2_quotes WHERE id = ? AND tenant_id = ?")
      .bind(quoteId, tenant.tenant_id).first();
    if (!quote) return fail(404, "quote_not_found");
    if (quote.status !== "accepted") return fail(409, "quote_not_accepted");
    const entityId = id(); const created = now();
    try {
      await env.DB.batch([
        env.DB.prepare(`INSERT INTO sdv2_jobs (id, tenant_id, quote_id, status, due_date, created_at, updated_at) VALUES (?, ?, ?, 'scheduled', ?, ?, ?)`)
          .bind(entityId, tenant.tenant_id, quoteId, dueDate, created, created),
        await audit(env, tenant, identity, request, "job.created", "job", entityId, { quoteId }),
      ]);
    } catch (error) { return fail(error.message === "idempotency_key_required" ? 400 : 409, error.message === "idempotency_key_required" ? "idempotency_key_required" : "job_already_exists_or_write_conflict"); }
    return json({ id: entityId, quoteId, status: "scheduled" }, 201);
  }
  const jobStatus = path.match(/^\/api\/jobs\/([A-Za-z0-9_-]+)\/status$/);
  if (method === "PATCH" && jobStatus) {
    if (!canWrite(tenant.role)) return fail(403, "permission_denied");
    let body; try { body = await bodyJson(request); } catch { return fail(400, "invalid_request_body"); }
    const allowed = { scheduled: ["in_progress", "cancelled"], in_progress: ["completed", "cancelled"] };
    const job = await env.DB.prepare("SELECT id, status FROM sdv2_jobs WHERE id = ? AND tenant_id = ?")
      .bind(jobStatus[1], tenant.tenant_id).first();
    if (!job) return fail(404, "job_not_found");
    if (!allowed[job.status]?.includes(body.status)) return fail(409, "invalid_state_transition");
    try {
      await env.DB.batch([
        env.DB.prepare("UPDATE sdv2_jobs SET status = ?, updated_at = ? WHERE id = ? AND tenant_id = ? AND status = ?")
          .bind(body.status, now(), job.id, tenant.tenant_id, job.status),
        await audit(env, tenant, identity, request, `job.${body.status}`, "job", job.id),
      ]);
    } catch (error) { return fail(error.message === "idempotency_key_required" ? 400 : 409, error.message === "idempotency_key_required" ? "idempotency_key_required" : "write_conflict"); }
    return json({ id: job.id, status: body.status });
  }
  if (method === "GET" && path === "/api/audit") {
    if (!canAdmin(tenant.role)) return fail(403, "permission_denied");
    const rows = await env.DB.prepare("SELECT id, actor_email, actor_role, action, entity_type, entity_id, request_id, outcome, details_json, created_at FROM sdv2_audit_events WHERE tenant_id = ? ORDER BY created_at DESC LIMIT 200")
      .bind(tenant.tenant_id).all();
    return json({ items: rows.results });
  }
  return fail(404, "not_found");
}

export async function handleRequest(request, env) {
  const url = new URL(request.url);
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: { "allow": "GET, POST, PATCH, OPTIONS", "cache-control": "no-store" } });
  if (url.pathname === "/api/health" && request.method === "GET") {
    if (!env.DB) return json({ status: "degraded", database: false }, 503);
    try {
      await env.DB.prepare("SELECT 1 AS ok").first();
      return json({ status: "ok", database: true, service: "capital-king-service-desk-stage-v2" });
    } catch { return json({ status: "degraded", database: false }, 503); }
  }
  if (!url.pathname.startsWith("/api/")) {
    if (env.ASSETS) {
      const asset = await env.ASSETS.fetch(request);
      const headers = new Headers(asset.headers);
      headers.set("cache-control", "no-store");
      headers.set("x-content-type-options", "nosniff");
      headers.set("referrer-policy", "no-referrer");
      headers.set("permissions-policy", "camera=(), microphone=(), geolocation=()");
      headers.set("content-security-policy", "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'");
      return new Response(asset.body, { status: asset.status, statusText: asset.statusText, headers });
    }
    return fail(404, "not_found");
  }
  let auth;
  try { auth = await authenticate(request, env); }
  catch { return fail(503, "service_unavailable"); }
  if (auth.error) return auth.error;
  try { return await routeApi(request, env, auth, url); }
  catch { return fail(500, "internal_error"); }
}

export default { fetch: handleRequest };
