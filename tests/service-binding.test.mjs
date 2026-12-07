import test from "node:test";
import assert from "node:assert/strict";
import worker from "../src/index.js";

test("API proxy forwards Firebase bearer identity token unchanged", async () => {
  let forwardedAuthorization = null;
  let forwardedPath = null;
  const request = new Request("https://service-desk.example/api/v1/session", {
    method: "GET",
    headers: { authorization: "Bearer synthetic-firebase-id-token", "x-request-id": "qa-001" }
  });
  const response = await worker.fetch(request, {
    REVENUE_HUB_API: {
      async fetch(forwarded) {
        forwardedAuthorization = forwarded.headers.get("authorization");
        forwardedPath = new URL(forwarded.url).pathname;
        return Response.json({ authenticated: true, role: "owner" });
      }
    }
  });
  assert.equal(response.status, 200);
  assert.equal(forwardedAuthorization, "Bearer synthetic-firebase-id-token");
  assert.equal(forwardedPath, "/api/v1/session");
});

test("API proxy fails closed when service binding is missing", async () => {
  const response = await worker.fetch(
    new Request("https://service-desk.example/api/v1/state"),
    {}
  );
  assert.equal(response.status, 503);
  assert.equal((await response.json()).error, "Revenue Hub service binding is not configured");
});

test("non-API requests are served from the assets binding", async () => {
  const response = await worker.fetch(new Request("https://service-desk.example/"), {
    ASSETS: { fetch: async () => new Response("synthetic asset", { status: 200 }) }
  });
  assert.equal(response.status, 200);
  assert.equal(await response.text(), "synthetic asset");
});
