import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const worker = await readFile(new URL("../worker/index.js", import.meta.url), "utf8");
const gas = await readFile(new URL("../gas/Code.gs", import.meta.url), "utf8");
const ui = await readFile(new URL("../public/index.html", import.meta.url), "utf8");
const sw = await readFile(new URL("../public/sw.js", import.meta.url), "utf8");
const migration = await readFile(new URL("../migrations/0001_identity_audit.sql", import.meta.url), "utf8");
const authMigration = await readFile(new URL("../migrations/0002_app_password_sessions.sql", import.meta.url), "utf8");

test("Cloudflare Access JWT signature, issuer, audience and expiry are checked", () => {
  assert.match(worker, /cf-access-jwt-assertion/);
  assert.match(worker, /crypto\.subtle\.verify/);
  assert.match(worker, /claims\.iss/);
  assert.match(worker, /auds\.includes\(aud\)/);
  assert.match(worker, /claims\.exp<=now/);
});

test("Tenant and role are resolved server-side, not trusted from the browser", () => {
  assert.match(worker, /FROM memberships m JOIN tenants t/);
  assert.match(worker, /delete payload\.tenantId/);
  assert.match(worker, /delete payload\.role/);
  assert.match(worker, /multiple inventory memberships/i);
});

test("Write permissions distinguish operators from administrators", () => {
  assert.match(worker, /WRITE_ROLES=\["operator","admin","owner"\]/);
  assert.match(worker, /ADMIN_ROLES=\["admin","owner"\]/);
  assert.match(worker, /outcome:"denied"/);
});

test("Worker signs Apps Script payloads with HMAC and a timestamped nonce", () => {
  assert.match(worker, /name:"HMAC",hash:"SHA-256"/);
  assert.match(worker, /ts\+"\."\+nonce\+"\."\+payload/);
  assert.match(worker, /JSON\.stringify\(\{ts,nonce,sig,payload\}\)/);
});

test("Apps Script verifies HMAC, freshness and nonce replay", () => {
  assert.match(gas, /computeHmacSha256Signature/);
  assert.match(gas, /Request timestamp expired/);
  assert.match(gas, /Request signature is invalid/);
  assert.match(gas, /already been used/);
});


test("Inventory password is stored as a salted hash, not plaintext", () => {
  assert.match(gas, /ACCESS_SALT/);
  assert.match(gas, /ACCESS_HASH/);
  assert.match(gas, /function hashPassword_/);
  assert.match(gas, /computeHmacSha256Signature/);
  assert.match(gas, /for\(let i=1;i<100000;i\+\+\)/);
  assert.match(gas, /function verifyPassword_/);
});

test("Five failed inventory password attempts trigger a temporary lockout", () => {
  assert.match(worker, /MAX_PASSWORD_FAILURES=5/);
  assert.match(worker, /LOCKOUT_SECONDS=900/);
  assert.match(worker, /failed_attempts/);
  assert.match(worker, /locked_until/);
  assert.match(worker, /Five failed attempts/);
  assert.match(authMigration, /CREATE TABLE IF NOT EXISTS auth_attempts/);
  assert.match(authMigration, /CREATE TABLE IF NOT EXISTS app_sessions/);
});

test("Inventory sessions are short-lived and use an HttpOnly Secure cookie", () => {
  assert.match(worker, /APP_SESSION_SECONDS=21600/);
  assert.match(worker, /HttpOnly; Secure; SameSite=Strict/);
  assert.match(worker, /function requireAppSession/);
});

test("Spreadsheet reads are tenant-scoped", () => {
  assert.match(gas, /function tenantRows_\(name,tenant\)/);
  assert.match(gas, /\.filter\(r=>r\[0\]===tenant\)/);
  assert.match(gas, /req\.tenantId!==config_\(\)\.TENANT_ID/);
});

test("Concurrent writes use a script lock and a request journal", () => {
  assert.match(gas, /LockService\.getScriptLock/);
  assert.match(gas, /function beginRequest_/);
  assert.match(gas, /function completeRequest_/);
  assert.match(gas, /status==="COMPLETED"/);
});

test("Stock cannot go negative and movement quantities are whole positive integers", () => {
  assert.match(gas, /int_\(d\.quantity,1,"Quantity"\)/);
  assert.match(gas, /if\(after<0\)/);
  assert.match(gas, /stockBefore/);
});

test("Formula-leading user strings are escaped before spreadsheet writes", () => {
  assert.match(gas, /function literal_/);
  assert.match(gas, /\^\[=\+\\-@\\t\\r\]/);
  assert.match(gas, /rec\.map\(literal_\)/);
});

test("Product metadata edits preserve the existing stock quantity", () => {
  assert.match(gas, /old\?Number\(old\[7\]\):0/);
});

test("Low-stock alerts require a positive minimum and a downward threshold crossing", () => {
  assert.match(gas, /min>0&&after<=min/);
  assert.match(gas, /before>min&&after<=min/);
  assert.match(gas, /String\(p\[10\]\)==="PENDING"/);
  assert.match(gas, /markAlertSent_/);
  assert.match(gas, /if\(min===0\|\|!isLow\)/);
});

test("Sales ranking counts only stock-outs classified as SALE", () => {
  assert.match(gas, /r\[3\]==="OUT"&&r\[10\]==="SALE"/);
});

test("D1 schema enforces role values and unique tenant request audit IDs", () => {
  assert.match(migration, /CHECK\(role IN \('owner','admin','operator','viewer'\)\)/);
  assert.match(migration, /UNIQUE\(tenant_id,request_id\)/);
});

test("Service worker never caches authenticated API or Access identity routes", () => {
  assert.match(sw, /pathname\.startsWith\("\/api\/"\)/);
  assert.match(sw, /pathname\.startsWith\("\/cdn-cgi\/"\)/);
});

test("Frontend offers manual barcode fields and camera scanning", () => {
  assert.match(ui, /name="barcode"/);
  assert.match(ui, /BarcodeDetector/);
  assert.match(ui, /getUserMedia/);
});

test("Frontend has responsive mobile navigation and reduced-motion support", () => {
  assert.match(ui, /@media\(max-width:760px\)/);
  assert.match(ui, /prefers-reduced-motion:reduce/);
  assert.match(ui, /:focus-visible/);
});

test("Frontend contains no hard-coded authentication or HMAC secrets", () => {
  assert.doesNotMatch(ui, /GAS_HMAC_SECRET|INVENTORY_HMAC_SECRET|ACCESS_AUD/);
});


test("Inventory session cookie is parsed when Access cookies precede it", () => {
  assert.match(worker, /match\\(\\/\\(\\?:\\^\\|;\\\\s\\*\\)inv_session=/);
});
