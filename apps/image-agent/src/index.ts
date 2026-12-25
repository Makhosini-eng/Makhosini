export interface Env {
  AI: { run(model: string, input: { prompt: string; steps?: number; seed?: number }): Promise<{ image: string }> };
  API_TOKEN: string;
  ALLOWED_ORIGIN?: string;
}

type ImageRequest = { prompt?: unknown; style?: unknown; aspectRatio?: unknown; seed?: unknown; steps?: unknown };
const MODEL = "@cf/black-forest-labs/flux-1-schnell";
const MAX_PROMPT_LENGTH = 1800;
const STYLES: Record<string, string> = {
  photorealistic: "Photorealistic, physically plausible materials, accurate details, natural light and professional composition.",
  editorial: "Premium editorial art direction, deliberate composition, refined typography-safe negative space and visual hierarchy.",
  product: "Premium commercial product photography, controlled studio lighting, realistic materials and precise product focus.",
  cinematic: "Cinematic art direction, intentional framing, atmospheric depth, motivated lighting and controlled contrast.",
  illustration: "High-quality contemporary illustration, clear silhouette, coherent visual language and balanced composition."
};
const RATIOS = new Set(["1:1", "4:3", "3:4", "16:9", "9:16"]);

function json(data: unknown, status = 200, headers: HeadersInit = {}) {
  return new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", ...headers } });
}
function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
function cors(request: Request, env: Env): HeadersInit {
  const origin = request.headers.get("Origin");
  if (!origin || !env.ALLOWED_ORIGIN || origin !== env.ALLOWED_ORIGIN) return { Vary: "Origin" };
  return { "Access-Control-Allow-Origin": env.ALLOWED_ORIGIN, "Access-Control-Allow-Methods": "POST, GET, OPTIONS", "Access-Control-Allow-Headers": "Authorization, Content-Type", "Access-Control-Max-Age": "86400", Vary: "Origin" };
}
function buildPrompt(input: ImageRequest): { prompt: string; ratio: string } {
  if (typeof input.prompt !== "string" || !input.prompt.trim()) throw new Error("A non-empty prompt is required.");
  const raw = input.prompt.trim();
  if (raw.length > MAX_PROMPT_LENGTH) throw new Error("Prompt must be 1,800 characters or fewer.");
  const style = typeof input.style === "string" ? input.style : "photorealistic";
  if (!(style in STYLES)) throw new Error("Unsupported style preset.");
  const ratio = typeof input.aspectRatio === "string" ? input.aspectRatio : "1:1";
  if (!RATIOS.has(ratio)) throw new Error("Unsupported aspect ratio.");
  return { ratio, prompt: [raw, STYLES[style], "Compose for a " + ratio + " aspect ratio with safe margins.", "Avoid unintended text, watermarks, malformed anatomy, duplicated objects, clutter and inconsistent shadows."].join("\n\n") };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const headers = cors(request, env);
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });
    if (request.method === "GET" && url.pathname === "/health") return json({ service: "capital-king-image-agent", status: "ready", deployment: "unverified", model: MODEL }, 200, headers);
    if (request.method !== "POST" || url.pathname !== "/v1/images") return json({ error: "Not found" }, 404, headers);
    const auth = request.headers.get("Authorization") || "";
    const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
    if (!env.API_TOKEN || !safeEqual(token, env.API_TOKEN)) return json({ error: "Unauthorized" }, 401, headers);
    const length = Number(request.headers.get("Content-Length") || "0");
    if (length > 16384) return json({ error: "Request body too large" }, 413, headers);
    let body: ImageRequest;
    try { body = await request.json() as ImageRequest; } catch { return json({ error: "Invalid JSON body" }, 400, headers); }
    let built: { prompt: string; ratio: string };
    try { built = buildPrompt(body); } catch (error) { return json({ error: error instanceof Error ? error.message : "Invalid request" }, 400, headers); }
    const steps = body.steps === undefined ? 4 : body.steps;
    if (!Number.isInteger(steps) || (steps as number) < 1 || (steps as number) > 8) return json({ error: "steps must be an integer from 1 to 8" }, 400, headers);
    if (body.seed !== undefined && (!Number.isInteger(body.seed) || (body.seed as number) < 0 || (body.seed as number) > 2147483647)) return json({ error: "seed must be a non-negative 32-bit integer" }, 400, headers);
    try {
      const started = Date.now();
      const result = await env.AI.run(MODEL, { prompt: built.prompt, steps: steps as number, ...(body.seed === undefined ? {} : { seed: body.seed as number }) });
      if (!result || typeof result.image !== "string" || !result.image) return json({ error: "Provider returned no image." }, 502, headers);
      return json({ status: "completed", provider: "cloudflare-workers-ai", model: MODEL, aspectRatioInstruction: built.ratio, seed: body.seed ?? null, steps, latencyMs: Date.now() - started, image: "data:image/jpeg;charset=utf-8;base64," + result.image, note: "Persistence, visual QA and job history are not yet enabled." }, 200, headers);
    } catch {
      return json({ error: "Image generation failed. No automatic retry was attempted." }, 502, headers);
    }
  }
};
