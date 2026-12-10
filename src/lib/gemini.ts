// Calls Gemini and returns JSON shaped by a schema.
// The API key stays on the server. If one model is missing or failing, the next one is tried.

const MODELS = [
  process.env.GEMINI_MODEL,
  "gemini-3.6-flash",
  "gemini-3.5-flash",
  "gemini-3.5-flash-lite",
].filter((m): m is string => Boolean(m));

export type GeminiResult<T> = { ok: true; data: T } | { ok: false; busy: boolean; error: string };

export function hasKey(): boolean {
  return Boolean(process.env.GEMINI_API_KEY);
}

// Models that just failed are skipped for a while, so one overloaded model doesn't slow every turn
const resting = new Map<string, number>();
function rest(model: string, ms: number) {
  resting.set(model, Date.now() + ms);
}

export async function askJSON<T>(
  prompt: string,
  schema: Record<string, unknown>,
  temperature = 0.7,
): Promise<GeminiResult<T>> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return { ok: false, busy: false, error: "No Gemini API key set." };

  // Try rested models first; if every model is resting, try them all anyway
  const ready = MODELS.filter((m) => (resting.get(m) ?? 0) < Date.now());
  const order = ready.length ? ready : MODELS;

  let lastError = "Tobi is having trouble thinking. Try again in a minute.";
  let busy = false;
  for (const model of order) {
    let res: Response;
    try {
      res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: "POST",
        signal: AbortSignal.timeout(15_000), // a stuck model shouldn't freeze the lesson: move on to the next one
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: {
            temperature,
            responseMimeType: "application/json",
            responseSchema: schema,
            thinkingConfig: { thinkingLevel: "low" }, // Tobi needs quick replies more than deep thought
          },
        }),
      });
    } catch (e) {
      if (e instanceof DOMException && e.name === "TimeoutError") {
        console.error(`Gemini ${model} timed out`);
        rest(model, 60_000);
        lastError = "Tobi is thinking very slowly right now. Try again in a moment.";
        continue;
      }
      // A dropped connection to one model: try the next one before giving up
      console.error(`Gemini ${model} request failed: ${e instanceof Error ? e.message : e}`);
      lastError = "Couldn't reach Tobi's brain just now. Try again in a moment.";
      continue;
    }

    if (!res.ok) {
      console.error(`Gemini ${model} returned ${res.status}: ${(await res.text()).slice(0, 300)}`);
      if (res.status === 429) {
        busy = true; // quotas are per model, so the next one may still have room
        rest(model, 60_000);
      } else if (res.status === 503 || res.status >= 500) rest(model, 60_000);
      else if (res.status === 404) rest(model, 60 * 60_000);
      continue;
    }

    try {
      const data = await res.json();
      const parts: { text?: string; thought?: boolean }[] = data?.candidates?.[0]?.content?.parts ?? [];
      const text = parts
        .filter((p) => !p.thought)
        .map((p) => p.text ?? "")
        .join("");
      return { ok: true, data: JSON.parse(text) as T };
    } catch {
      lastError = "Tobi got muddled. Try again.";
    }
  }
  if (busy) return { ok: false, busy: true, error: "Tobi is talking to lots of students right now. Wait a minute, then try again." };
  return { ok: false, busy: false, error: lastError };
}

// Small helpers for writing schemas
export const str = { type: "STRING" };
export const strList = { type: "ARRAY", items: { type: "STRING" } };
export const int = { type: "INTEGER" };
export function obj(properties: Record<string, unknown>, required = Object.keys(properties)) {
  return { type: "OBJECT", properties, required };
}
export function list(items: Record<string, unknown>) {
  return { type: "ARRAY", items };
}
