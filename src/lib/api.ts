// Calls our own API routes from the browser. Whatever goes wrong (offline, a timeout, a server crash),
// the caller gets { ok: false, error } with a sentence a student can act on, never a raw error.

type Failure = { ok: false; error: string };

export async function postJSON<T extends { ok: boolean }>(path: string, body: unknown): Promise<T | Failure> {
  if (typeof navigator !== "undefined" && navigator.onLine === false)
    return { ok: false, error: "You're offline. Reconnect to the internet, then try again." };

  let res: Response;
  try {
    res = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(60_000),
    });
  } catch (e) {
    if (e instanceof DOMException && e.name === "TimeoutError")
      return { ok: false, error: "Tobi took too long to answer. Try again." };
    return { ok: false, error: "Couldn't reach Tobi. Check your connection and try again." };
  }

  try {
    const data = (await res.json()) as T | Failure;
    if (!data.ok && !("error" in data && data.error)) return { ok: false, error: "Something went wrong. Try again." };
    return data;
  } catch {
    // Not JSON: usually the server fell over or a proxy returned an error page
    return {
      ok: false,
      error: res.status === 429 ? "Tobi needs a quick breather. Try again in a minute." : "Tobi had a hiccup. Try again.",
    };
  }
}
