/**
 * Private Inventory API gateway.
 * Cloudflare Access authenticates users; D1 resolves tenant membership and roles.
 * Google Apps Script/Sheets handles inventory records behind an HMAC-signed request.
 */
const JSON_HEADERS={"content-type":"application/json; charset=utf-8","cache-control":"no-store"};
const WRITE_ROLES=["operator","admin","owner"],ADMIN_ROLES=["admin","owner"];
const APP_SESSION_SECONDS=21600,MAX_PASSWORD_FAILURES=5,LOCKOUT_SECONDS=900;
export default {async fetch(request,env){
 const url=new URL(request.url);
 if(url.pathname.startsWith("/api/")){
  try{
   if(request.method==="OPTIONS")return corsPreflight(request,env);
   const identity=await authenticate(request,env);
   const member=await resolveMembership(identity.email,env);
   if(!member)return json({error:"No active inventory membership was found."},403,request,env);
   if(member.tenant_status!=="active")return json({error:"This inventory workspace is suspended."},403,request,env);
   if(url.pathname==="/api/unlock"&&request.method==="POST")return await unlockInventory(request,env,identity,member);
   if(url.pathname==="/api/logout"&&request.method==="POST")return await logoutInventory(request,env,identity,member);
   await requireAppSession(request,env,identity,member);
   return await routeApi(request,url,env,identity,member);
  }catch(error){const status=error.status||500;return json({error:status===500?"The request could not be completed.":error.message},status,request,env);}
 }
 if(!env.ASSETS)return new Response("Static assets binding is not configured.",{status:503});
 return env.ASSETS.fetch(request);
}};

async function unlockInventory(request,env,identity,member){
 const input=await request.json().catch(()=>null),password=String(input&&input.password||""),requestId=String(input&&input.requestId||"");
 if(!/^[A-Za-z0-9-]{16,100}$/.test(requestId)||password.length<1||password.length>256)return json({error:"Enter the inventory password."},400,request,env);
 const now=Math.floor(Date.now()/1000);
 const attempt=await env.DB.prepare("SELECT failed_attempts,locked_until FROM auth_attempts WHERE tenant_id=? AND email=?").bind(member.tenant_id,identity.email).first();
 if(attempt&&Number(attempt.locked_until||0)>now)return json({error:"Inventory access is temporarily locked. Try again later."},423,request,env);
 const result=await callAppsScript(env,member,identity,"verifyPassword",{password});
 if(!result.passwordValid){
  const priorFailures=attempt&&Number(attempt.locked_until||0)>0&&Number(attempt.locked_until)<=now?0:Number(attempt&&attempt.failed_attempts||0);
  const count=priorFailures+1,lockedUntil=count>=MAX_PASSWORD_FAILURES?now+LOCKOUT_SECONDS:null;
  await env.DB.prepare("INSERT INTO auth_attempts(tenant_id,email,failed_attempts,locked_until,updated_at) VALUES(?,?,?,?,?) ON CONFLICT(tenant_id,email) DO UPDATE SET failed_attempts=excluded.failed_attempts,locked_until=excluded.locked_until,updated_at=excluded.updated_at")
   .bind(member.tenant_id,identity.email,Math.min(count,MAX_PASSWORD_FAILURES),lockedUntil,new Date().toISOString()).run();
  await writeAudit(env,{tenantId:member.tenant_id,email:identity.email,role:member.role,action:"unlock",entityType:"session",entityId:"",requestId,outcome:"denied",details:{failedAttempts:Math.min(count,MAX_PASSWORD_FAILURES)}});
  return json({error:lockedUntil?"Five failed attempts. Inventory access is locked for 15 minutes.":"Incorrect inventory password. Attempt "+count+" of 5."},lockedUntil?423:401,request,env);
 }
 await env.DB.prepare("DELETE FROM auth_attempts WHERE tenant_id=? AND email=?").bind(member.tenant_id,identity.email).run();
 const rawToken=crypto.randomUUID()+crypto.randomUUID(),tokenHash=await sha256Hex(rawToken),expires=now+APP_SESSION_SECONDS;
 await env.DB.prepare("INSERT INTO app_sessions(token_hash,tenant_id,email,expires_at) VALUES(?,?,?,?)").bind(tokenHash,member.tenant_id,identity.email,expires).run();
 await writeAudit(env,{tenantId:member.tenant_id,email:identity.email,role:member.role,action:"unlock",entityType:"session",entityId:"",requestId,outcome:"success",details:{}});
 const headers={"set-cookie":"inv_session="+rawToken+"; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age="+APP_SESSION_SECONDS};
 return json({ok:true,email:identity.email,expiresAt:expires},200,request,env,headers);
}
async function requireAppSession(request,env,identity,member){
 const cookie=request.headers.get("cookie")||"",match=cookie.match(/(?:^|;\\s*)inv_session=([^;]+)/);
 if(!match)throw httpError(401,"Enter the inventory password to unlock this workspace.");
 const hash=await sha256Hex(decodeURIComponent(match[1])),now=Math.floor(Date.now()/1000);
 const session=await env.DB.prepare("SELECT token_hash FROM app_sessions WHERE token_hash=? AND tenant_id=? AND email=? AND expires_at>?").bind(hash,member.tenant_id,identity.email,now).first();
 if(!session)throw httpError(401,"Inventory session expired. Enter the inventory password again.");
}
async function logoutInventory(request,env,identity,member){
 const cookie=request.headers.get("cookie")||"",match=cookie.match(/(?:^|;\\s*)inv_session=([^;]+)/);
 if(match){const hash=await sha256Hex(decodeURIComponent(match[1]));await env.DB.prepare("DELETE FROM app_sessions WHERE token_hash=? AND tenant_id=? AND email=?").bind(hash,member.tenant_id,identity.email).run();}
 return json({ok:true},200,request,env,{"set-cookie":"inv_session=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0"});
}
async function sha256Hex(value){
 const bytes=new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value)));
 return Array.from(bytes,b=>b.toString(16).padStart(2,"0")).join("");
}
async function routeApi(request,url,env,identity,member){
 const reads={"/api/bootstrap":"bootstrap","/api/movements/recent":"recentMovements","/api/reports/top-products":"topProducts"};
 if(request.method==="GET"&&reads[url.pathname]){const result=await callAppsScript(env,member,identity,reads[url.pathname],{});if(url.pathname==="/api/bootstrap"){result.role=member.role;result.email=identity.email;}return json(result,200,request,env);}
 if(request.method!=="POST")return json({error:"Method not allowed."},405,request,env);
 const input=await request.json().catch(()=>null);
 if(!input||typeof input!=="object"||Array.isArray(input))return json({error:"Invalid JSON request."},400,request,env);
 const requestId=String(input.requestId||"");
 if(!/^[A-Za-z0-9-]{16,100}$/.test(requestId))return json({error:"A valid unique request ID is required."},400,request,env);
 const routes={
  "/api/products/save":{action:"saveProduct",roles:WRITE_ROLES,entity:"product"},
  "/api/products/archive":{action:"archiveProduct",roles:ADMIN_ROLES,entity:"product"},
  "/api/suppliers/save":{action:"saveSupplier",roles:WRITE_ROLES,entity:"supplier"},
  "/api/suppliers/archive":{action:"archiveSupplier",roles:ADMIN_ROLES,entity:"supplier"},
  "/api/movements":{action:"createMovement",roles:WRITE_ROLES,entity:"movement"}
 };
 const route=routes[url.pathname];
 if(!route)return json({error:"Route not found."},404,request,env);
 if(!route.roles.includes(member.role)){await writeAudit(env,{tenantId:member.tenant_id,email:identity.email,role:member.role,action:route.action,entityType:route.entity,entityId:String(input.id||input.productId||""),requestId,outcome:"denied",details:{reason:"role_not_permitted"}});return json({error:"Your role cannot perform this operation."},403,request,env);}
 const payload={...input};delete payload.tenantId;delete payload.role;delete payload.actor;
 const result=await callAppsScript(env,member,identity,route.action,payload);
 await writeAudit(env,{tenantId:member.tenant_id,email:identity.email,role:member.role,action:route.action,entityType:route.entity,entityId:String(payload.id||payload.productId||""),requestId,outcome:"success",details:{replayed:Boolean(result.replayed)}});
 return json(result,200,request,env);
}
async function authenticate(request,env){
 const token=request.headers.get("cf-access-jwt-assertion");if(!token)throw httpError(401,"Cloudflare Access authentication is required.");
 const team=String(env.ACCESS_TEAM_DOMAIN||"").replace(/\/+$/,""),aud=String(env.ACCESS_AUD||"");
 if(!team||!aud)throw httpError(503,"Access verification is not configured.");
 const parts=token.split(".");if(parts.length!==3)throw httpError(401,"Invalid Access token.");
 const header=decodeJwtPart(parts[0]),claims=decodeJwtPart(parts[1]),now=Math.floor(Date.now()/1000);
 if(header.alg!=="RS256"||!header.kid)throw httpError(401,"Unsupported Access token.");
 const auds=Array.isArray(claims.aud)?claims.aud:[claims.aud];
 if(claims.iss!==team||!auds.includes(aud)||!claims.exp||claims.exp<=now||(claims.nbf&&claims.nbf>now))throw httpError(401,"Access token claims are invalid or expired.");
 const jwks=await getJwks(team),jwk=jwks.keys.find(k=>k.kid===header.kid);if(!jwk)throw httpError(401,"Access signing key was not found.");
 const key=await crypto.subtle.importKey("jwk",jwk,{name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"},false,["verify"]);
 const valid=await crypto.subtle.verify("RSASSA-PKCS1-v1_5",key,base64UrlToBytes(parts[2]),new TextEncoder().encode(parts[0]+"."+parts[1]));
 if(!valid)throw httpError(401,"Access token signature is invalid.");
 const email=String(claims.email||"").trim().toLowerCase();if(!email||email.length>254)throw httpError(401,"Access identity has no valid email claim.");
 return {email,subject:String(claims.sub||"")};
}
async function getJwks(team){
 const cacheKey="https://access-jwks-cache.invalid/"+encodeURIComponent(team),cache=caches.default,cached=await cache.match(cacheKey);
 if(cached)return cached.json();
 const response=await fetch(team+"/cdn-cgi/access/certs",{headers:{accept:"application/json"}});
 if(!response.ok)throw httpError(503,"Unable to retrieve Access signing keys.");
 const data=await response.json();await cache.put(cacheKey,new Response(JSON.stringify(data),{headers:{"cache-control":"public,max-age=300"}}));return data;
}
async function resolveMembership(email,env){
 if(!env.DB)throw httpError(503,"Identity database is not configured.");
 const result=await env.DB.prepare("SELECT m.tenant_id,m.role,m.status AS member_status,t.status AS tenant_status FROM memberships m JOIN tenants t ON t.id=m.tenant_id WHERE lower(m.email)=? LIMIT 2").bind(email).all();
 const rows=(result.results||[]).filter(row=>row.member_status==="active");
 if(rows.length>1)throw httpError(409,"This identity has multiple inventory memberships. A server-side workspace selection must be configured.");
 return rows.length===1?rows[0]:null;
}
async function callAppsScript(env,member,identity,action,data){
 if(!env.GAS_WEB_APP_URL||!env.GAS_HMAC_SECRET)throw httpError(503,"Inventory integration is not configured.");
 const ts=String(Math.floor(Date.now()/1000)),nonce=crypto.randomUUID();
 const payload=JSON.stringify({action,tenantId:member.tenant_id,actor:{email:identity.email,role:member.role},data});
 const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(env.GAS_HMAC_SECRET),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
 const sig=bytesToBase64(new Uint8Array(await crypto.subtle.sign("HMAC",key,new TextEncoder().encode(ts+"."+nonce+"."+payload))));
 const envelope=JSON.stringify({ts,nonce,sig,payload});
 const response=await fetch(env.GAS_WEB_APP_URL,{method:"POST",headers:{"content-type":"application/json"},body:envelope});
 const result=await response.json().catch(()=>null);
 if(!result||!response.ok||result.ok===false)throw httpError(502,result&&result.error?result.error:"Inventory backend returned an invalid response.");
 return result;
}
async function writeAudit(env,e){
 await env.DB.prepare("INSERT OR IGNORE INTO audit_events(id,tenant_id,actor_email,actor_role,action,entity_type,entity_id,request_id,outcome,details_json) VALUES(?,?,?,?,?,?,?,?,?,?)")
 .bind(crypto.randomUUID(),e.tenantId,e.email,e.role,e.action,e.entityType,e.entityId,e.requestId,e.outcome,JSON.stringify(e.details||{})).run();
}
function json(data,status,request,env,extra){
 const h=new Headers(JSON_HEADERS),origin=request.headers.get("origin"),allowed=String(env.APP_ORIGIN||"");
 if(origin&&allowed&&origin===allowed){h.set("access-control-allow-origin",origin);h.set("vary","Origin");h.set("access-control-allow-credentials","true");}
 Object.entries(extra||{}).forEach(([k,v])=>h.set(k,v));
 return new Response(JSON.stringify(data),{status,headers:h});
}
function corsPreflight(request,env){
 const origin=request.headers.get("origin");if(!origin||origin!==String(env.APP_ORIGIN||""))return new Response(null,{status:403});
 return new Response(null,{status:204,headers:{"access-control-allow-origin":origin,"access-control-allow-credentials":"true","access-control-allow-methods":"GET,POST,OPTIONS","access-control-allow-headers":"content-type","access-control-max-age":"600","vary":"Origin"}});
}
function decodeJwtPart(v){try{return JSON.parse(new TextDecoder().decode(base64UrlToBytes(v)));}catch{throw httpError(401,"Malformed Access token.");}}
function base64UrlToBytes(v){const b=v.replace(/-/g,"+").replace(/_/g,"/")+"=".repeat((4-v.length%4)%4);return Uint8Array.from(atob(b),c=>c.charCodeAt(0));}
function bytesToBase64(a){let s="";a.forEach(b=>s+=String.fromCharCode(b));return btoa(s);}
function httpError(status,message){const e=new Error(message);e.status=status;return e;}
