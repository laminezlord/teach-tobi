// A simple per-IP rate limit for the API routes, so one visitor can't use up the Gemini quota for everyone.
// It's kept in memory, so on a serverless host each instance counts separately. That's fine for a demo:
// it stops runaway loops and casual abuse, not a determined attacker.

const LIMITS = {
  plan: { max: 8, windowMs: 60_000 },
  turn: { max: 30, windowMs: 60_000 },
  report: { max: 8, windowMs: 60_000 },
} as const;

export type Bucket = keyof typeof LIMITS;

const hits = new Map<string, number[]>();

export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return request.headers.get("x-real-ip") ?? "local";
}

// Returns null if the request may go ahead, or a ready-made 429 response if not
export function rateLimit(request: Request, bucket: Bucket): Response | null {
  const { max, windowMs } = LIMITS[bucket];
  const key = `${bucket}:${clientIp(request)}`;
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);

  if (recent.length >= max) {
    hits.set(key, recent);
    const wait = Math.max(1, Math.ceil((windowMs - (now - recent[0])) / 1000));
    return Response.json(
      { ok: false, error: `Tobi needs a quick breather. Try again in ${wait} seconds.` },
      { status: 429, headers: { "Retry-After": String(wait) } },
    );
  }

  recent.push(now);
  hits.set(key, recent);
  // Keep memory small: forget visitors who've gone quiet
  if (hits.size > 5000) {
    for (const [k, times] of hits) if (!times.some((t) => now - t < 60_000)) hits.delete(k);
  }
  return null;
}
