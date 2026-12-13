import test from 'node:test';
import assert from 'node:assert/strict';
import { handleRequest } from '../src/worker.js';

test('health endpoint reports unavailable database without leaking configuration', async () => {
  const response = await handleRequest(new Request('https://stage.example/api/health'), {});
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), { status: 'degraded', database: false });
});
test('private API rejects requests without Cloudflare Access JWT', async () => {
  const response = await handleRequest(new Request('https://stage.example/api/enquiries'), { DB: {} });
  assert.equal(response.status, 401);
  assert.deepEqual(await response.json(), { error: 'authentication_required' });
});
test('unknown non-API path returns 404 when assets are not configured', async () => {
  const response = await handleRequest(new Request('https://stage.example/missing'), {});
  assert.equal(response.status, 404);
});
function base64url(bytes) {
  const data = typeof bytes === 'string' ? new TextEncoder().encode(bytes) : new Uint8Array(bytes);
  let binary = ''; for (const byte of data) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/=/g,'').replace(/\+/g,'-').replace(/\//g,'_');
}
async function signedAccessToken() {
  const pair = await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify']);
  const jwk=await crypto.subtle.exportKey('jwk',pair.publicKey),kid=crypto.randomUUID();
  jwk.kid=kid;jwk.use='sig';jwk.alg='RS256';
  const h=base64url(JSON.stringify({alg:'RS256',typ:'JWT',kid}));
  const p=base64url(JSON.stringify({iss:'https://team.example.cloudflareaccess.com',aud:['test-aud'],sub:'synthetic-user',email:'owner@example.test',exp:Math.floor(Date.now()/1000)+300}));
  const input=h+'.'+p,signature=await crypto.subtle.sign('RSASSA-PKCS1-v1_5',pair.privateKey,new TextEncoder().encode(input));
  return {token:input+'.'+base64url(signature),jwk};
}
test('verified Access identity scopes reads to the resolved tenant', async () => {
  const {token,jwk}=await signedAccessToken(),originalFetch=globalThis.fetch,calls=[];
  globalThis.fetch=async()=>new Response(JSON.stringify({keys:[jwk]}),{status:200});
  const DB={prepare(sql){return{bind(...values){calls.push({sql,values});return{async all(){return sql.includes('FROM sdv2_tenants')?{success:true,results:[{tenant_id:'tenant-alpha',tenant_status:'active',role:'owner',membership_status:'active'}]}:{success:true,results:[]}},async first(){return null}}}}}};
  try{const response=await handleRequest(new Request('https://stage.example/api/enquiries',{headers:{'cf-access-jwt-assertion':token}}),{DB,ACCESS_TEAM_DOMAIN:'team.example.cloudflareaccess.com',ACCESS_AUD:'test-aud'});assert.equal(response.status,200);assert.deepEqual(await response.json(),{items:[]});assert.deepEqual(calls.find(x=>x.sql.includes('FROM sdv2_enquiries')).values,['tenant-alpha'])}finally{globalThis.fetch=originalFetch}
});
test('write ignores client-supplied tenant id and uses verified membership tenant', async () => {
  const {token,jwk}=await signedAccessToken(),originalFetch=globalThis.fetch,batches=[];
  globalThis.fetch=async()=>new Response(JSON.stringify({keys:[jwk]}),{status:200});
  const DB={prepare(sql){return{bind(...values){if(sql.includes('FROM sdv2_tenants'))return{async all(){return{success:true,results:[{tenant_id:'tenant-alpha',tenant_status:'active',role:'owner',membership_status:'active'}]}}};return{sql,values}}}},async batch(items){batches.push(items);return[]}};
  try{const response=await handleRequest(new Request('https://stage.example/api/enquiries',{method:'POST',headers:{'cf-access-jwt-assertion':token,'content-type':'application/json','idempotency-key':'request-00000001'},body:JSON.stringify({tenantId:'tenant-beta',customer:'Synthetic Customer',phone:'',service:'Repairs',details:''})}),{DB,ACCESS_TEAM_DOMAIN:'team.example.cloudflareaccess.com',ACCESS_AUD:'test-aud'});assert.equal(response.status,201);assert.equal(batches.length,1);assert.equal(batches[0][0].values[1],'tenant-alpha');assert.notEqual(batches[0][0].values[1],'tenant-beta')}finally{globalThis.fetch=originalFetch}
});
test('static app assets receive restrictive security headers', async () => {
  const response=await handleRequest(new Request('https://stage.example/'),{ASSETS:{fetch:async()=>new Response('<h1>stage</h1>',{headers:{'content-type':'text/html'}})}});
  assert.equal(response.status,200);assert.match(response.headers.get('content-security-policy'),/script-src 'self'/);assert.equal(response.headers.get('x-content-type-options'),'nosniff');assert.equal(response.headers.get('cache-control'),'no-store');
});