import { defineWorkersConfig } from "@cloudflare/vitest-pool-workers/config";

export default defineWorkersConfig({
  test: {
    poolOptions: {
      workers: {
        wrangler: { configPath: "./wrangler.jsonc" },
        miniflare: { bindings: { ACCESS_TEAM_DOMAIN: "https://test.cloudflareaccess.com", ACCESS_AUD: "test-audience" } }
      }
    }
  }
});
