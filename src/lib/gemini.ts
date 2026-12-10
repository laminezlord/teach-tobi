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

export async function askJSON<T>(
  prompt: string,
  schema: Record<string, unknown>,
  temperature = 0.7,
): Promise<GeminiResult<T>> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return { ok: false, busy: false, error: "No Gemini API key set." };

  let lastError = "Tobi is having trouble thinking. Try again in a minute.";
  for (const model of MODELS) {
    let res: Response;
    try {
      res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: "POST",
        signal: AbortSignal.timeout(25_000), // a stuck model shouldn't freeze the lesson: move on to the next one
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: {
            temperature,
            responseMimeType: "application/json",
            responseSchema: schema,
          },
        }),
      });
    } catch (e) {
      if (e instanceof DOMException && e.name === "TimeoutError") {
        console.error(`Gemini ${model} timed out`);
        lastError = "Tobi is thinking very slowly right now. Try again in a moment.";
        continue;
      }
      return { ok: false, busy: false, error: "Couldn't reach Tobi. Check your connection." };
    }

    if (res.status === 429)
      return { ok: false, busy: true, error: "Lots of lessons right now. Try again in a minute." };
    if (!res.ok) {
      console.error(`Gemini ${model} returned ${res.status}: ${(await res.text()).slice(0, 300)}`);
      continue; // try the next model
    }

    try {
      const data = await res.json();
      const parts: { text?: string }[] = data?.candidates?.[0]?.content?.parts ?? [];
      const text = parts.map((p) => p.text ?? "").join("");
      return { ok: true, data: JSON.parse(text) as T };
    } catch {
      lastError = "Tobi got muddled. Try again.";
    }
  }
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
