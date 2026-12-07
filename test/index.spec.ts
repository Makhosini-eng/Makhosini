import { describe, expect, it } from "vitest";
import worker from "../src/index";

describe("Service Desk staging Worker", () => {
  it("exposes a non-sensitive health check", async () => {
    const response = await worker.fetch(new Request("https://staging.example/api/health"), {
      DB: {} as D1Database,
      ASSETS: {} as Fetcher
    });
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ status: "ok", persistence: "d1" });
  });

  it("fails closed when a protected API request has no Access identity", async () => {
    const response = await worker.fetch(new Request("https://staging.example/api/state"), {
      DB: {} as D1Database,
      ASSETS: {} as Fetcher,
      ACCESS_TEAM_DOMAIN: "https://test.cloudflareaccess.com",
      ACCESS_AUD: "test-audience"
    });
    expect(response.status).toBe(401);
    expect(await response.json()).toMatchObject({ error: "UNAUTHENTICATED" });
  });

  it("does not expose protected state when Access configuration is missing", async () => {
    const response = await worker.fetch(new Request("https://staging.example/api/state", {
      headers: { "Cf-Access-Jwt-Assertion": "not.a.valid.jwt" }
    }), {
      DB: {} as D1Database,
      ASSETS: {} as Fetcher
    });
    expect(response.status).toBe(503);
    expect(await response.json()).toMatchObject({ error: "AUTH_NOT_CONFIGURED" });
  });
});
