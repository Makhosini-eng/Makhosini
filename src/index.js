export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) {
      if (!env.REVENUE_HUB_API) {
        return Response.json({ error: "Revenue Hub service binding is not configured" }, {
          status: 503,
          headers: { "cache-control": "no-store" }
        });
      }
      // Forward the original request so the Access assertion/cookie reaches the API worker.
      return env.REVENUE_HUB_API.fetch(request);
    }
    if (env.ASSETS) return env.ASSETS.fetch(request);
    return new Response("Static assets unavailable", { status: 503 });
  }
};
