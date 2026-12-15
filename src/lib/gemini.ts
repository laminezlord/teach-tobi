// Calls Gemini and returns JSON shaped by a schema.
// The API key stays on the server. If one model is missing, failing or slow, the next one is tried.

// Models a free-tier key (no billing) could use when tested on 15 December 2026, best first.
// Free-tier limits are counted per model, so a longer list also means more lessons a day.
const FREE_MODELS = [
  "gemini-3.6-flash",
  "gemini-3.5-flash",
  "gemini-3.5-flash-lite",
  "gemini-3-flash-preview",
  "gemini-3.1-flash-lite",
  "gemini-3.1-flash-lite-preview",
];
const MODELS = [...new Set([process.env.GEMINI_MODEL?.trim(), ...FREE_MODELS].filter((m): m is string => Boolean(m)))];

export type GeminiResult<T> = { ok: true; data: T } | { ok: false; busy: boolean; error: string };

export function hasKey(): boolean {
  return Boolean(process.env.GEMINI_API_KEY);
}

// Models that just failed are skipped for a while, so one overloaded model doesn't slow every turn
const resting = new Map<string, number>();
function rest(model: string, ms: number) {
  resting.set(model, Date.now() + ms);
}

// If a model hasn't answered after this long, the next one starts too and the first good answer wins
const BACKUP_AFTER = 5_000;
// No single model gets longer than this
const MODEL_TIMEOUT = 20_000;
// And the student never waits longer than this before being told to try again
const GIVE_UP_AFTER = 35_000;

type Failure = "busy" | "slow" | "unreachable" | "muddled" | "broken";

const MESSAGES: Record<Failure, string> = {
  busy: "Tobi is talking to lots of students right now. Wait a minute, then try again.",
  slow: "Tobi is thinking very slowly right now. Try again in a moment.",
  unreachable: "Couldn't reach Tobi's brain just now. Try again in a moment.",
  muddled: "Tobi got muddled. Try again.",
  broken: "Tobi is having trouble thinking. Try again in a minute.",
};

export async function askJSON<T>(
  prompt: string,
  schema: Record<string, unknown>,
  temperature = 0.7,
): Promise<GeminiResult<T>> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return { ok: false, busy: false, error: "No Gemini API key set." };

  // Skip models that are resting; if every model is resting, try them all anyway
  const ready = MODELS.filter((m) => (resting.get(m) ?? 0) < Date.now());
  const order = ready.length ? ready : MODELS;

  const body = JSON.stringify({
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    generationConfig: {
      temperature,
      responseMimeType: "application/json",
      responseSchema: schema,
      thinkingConfig: { thinkingLevel: "low" }, // Tobi needs quick replies more than deep thought
    },
  });

  return new Promise((resolve) => {
    const stop = new AbortController(); // cancels the slower models once one has answered
    const failures: Failure[] = [];
    let started = 0;
    let settled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const deadline = setTimeout(() => finish({ ok: false, busy: false, error: MESSAGES.slow }), GIVE_UP_AFTER);

    function finish(result: GeminiResult<T>) {
      settled = true;
      clearTimeout(timer);
      clearTimeout(deadline);
      stop.abort();
      resolve(result);
    }

    function startNext() {
      clearTimeout(timer);
      if (settled || started >= order.length) return;
      const model = order[started++];
      timer = setTimeout(startNext, BACKUP_AFTER);
      void callModel<T>(model, key!, body, stop.signal).then((result) => {
        if (settled) return;
        if (result.ok) return finish(result);
        failures.push(result.why);
        // Only give up when every model has failed
        if (failures.length === order.length) {
          const why = failures.includes("busy") ? "busy" : failures[failures.length - 1];
          return finish({ ok: false, busy: why === "busy", error: MESSAGES[why] });
        }
        startNext(); // it failed outright, so don't wait for the timer
      });
    }

    startNext();
  });
}

async function callModel<T>(
  model: string,
  key: string,
  body: string,
  stop: AbortSignal,
): Promise<{ ok: true; data: T } | { ok: false; why: Failure }> {
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST",
      signal: AbortSignal.any([stop, AbortSignal.timeout(MODEL_TIMEOUT)]),
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body,
    });

    if (!res.ok) {
      const detail = await res.text();
      let message = detail;
      try {
        message = JSON.parse(detail)?.error?.message ?? detail;
      } catch {
        // Not JSON: log the text as it is
      }
      const dayUsedUp = res.status === 429 && detail.includes("PerDay");
      console.error(`Gemini ${model} returned ${res.status}${dayUsedUp ? " (daily limit used up)" : ""}: ${message.replace(/\s+/g, " ").slice(0, 300)}`);
      // A missing model, no free access or a used-up day won't fix itself soon; being busy usually does
      if (res.status === 403 || res.status === 404 || dayUsedUp) rest(model, 60 * 60_000);
      else if (res.status === 429 || res.status >= 500) rest(model, 60_000);
      // Every failure moves on to the next model, because quotas and access are per model
      return { ok: false, why: res.status === 429 || res.status === 503 ? "busy" : "broken" };
    }

    const data = await res.json();
    const parts: { text?: string; thought?: boolean }[] = data?.candidates?.[0]?.content?.parts ?? [];
    const text = parts
      .filter((p) => !p.thought)
      .map((p) => p.text ?? "")
      .join("");
    return { ok: true, data: JSON.parse(text) as T };
  } catch (e) {
    if (stop.aborted) return { ok: false, why: "slow" }; // another model answered first
    if (e instanceof DOMException && e.name === "TimeoutError") {
      console.error(`Gemini ${model} timed out`);
      rest(model, 60_000);
      return { ok: false, why: "slow" };
    }
    if (e instanceof SyntaxError) {
      console.error(`Gemini ${model} sent an answer that wasn't valid JSON`);
      return { ok: false, why: "muddled" };
    }
    console.error(`Gemini ${model} request failed: ${e instanceof Error ? e.message : e}`);
    return { ok: false, why: "unreachable" };
  }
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
