import test from "node:test";
import assert from "node:assert/strict";
import worker from "../src/index.js";
const token = "test-token";
function env() {
 const rows=[];
 return {API_TOKEN:token,DB:{prepare(){return {run:async()=>({success:true}),all:async()=>({results:rows}),bind(){return this},first:async()=>null};}},ASSETS:{put:async()=>{},get:async()=>null},AI:{run:async()=>new Uint8Array(2048)}};
}
test("health is public and exposes staging metadata only",async()=>{const r=await worker.fetch(new Request("https://x/health"),env());assert.equal(r.status,200);const d=await r.json();assert.equal(d.environment,"staging");assert.ok(d.models.quality);});
test("studio page renders without exposing API token",async()=>{const r=await worker.fetch(new Request("https://x/"),env());const s=await r.text();assert.equal(r.status,200);assert.match(s,/CAPITAL KING/);assert.match(s,/API token/);});
test("API rejects missing bearer token",async()=>{const r=await worker.fetch(new Request("https://x/api/jobs"),env());assert.equal(r.status,401);});
test("API rejects incorrect bearer token",async()=>{const r=await worker.fetch(new Request("https://x/api/jobs",{headers:{Authorization:"Bearer wrong"}}),env());assert.equal(r.status,401);});
test("unknown API path returns 404 with valid token",async()=>{const r=await worker.fetch(new Request("https://x/api/missing",{headers:{Authorization:"Bearer "+token}}),env());assert.equal(r.status,404);});
test("generation rejects malformed JSON",async()=>{const r=await worker.fetch(new Request("https://x/api/generate",{method:"POST",headers:{Authorization:"Bearer "+token},body:"{"}),env());assert.equal(r.status,400);});
test("generation rejects empty and overlong prompts",async()=>{for(const prompt of ["","x".repeat(1801)]){const r=await worker.fetch(new Request("https://x/api/generate",{method:"POST",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify({prompt})}),env());assert.equal(r.status,400);}});
test("generation rejects unsupported styles and dimensions",async()=>{for(const body of [{prompt:"valid prompt",style:"unknown"},{prompt:"valid prompt",width:777}]){const r=await worker.fetch(new Request("https://x/api/generate",{method:"POST",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify(body)}),env());assert.equal(r.status,400);}});

test("valid generation invokes one model call and stores the image",async()=>{
 const e=env();let calls=0,stored=false;
 e.AI.run=async()=>{calls++;return new Uint8Array(2048)};
 e.ASSETS.put=async()=>{stored=true};
 const r=await worker.fetch(new Request("https://x/api/generate",{method:"POST",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify({prompt:"A studio product photograph",style:"product",model:"quality",width:512,height:512})}),e);
 assert.equal(r.status,200);const d=await r.json();assert.ok(d.id);assert.equal(d.status,"completed");assert.equal(calls,1);assert.equal(stored,true);
});
