import type { LessonState, Plan } from "@/lib/types";

// Tobi's brain map: every key idea lights up once the student has taught it.
// Wrong ideas Tobi believes show up in yellow, and get struck through once the student catches them.

export function BrainMap({
  plan,
  state,
  fresh,
}: {
  plan: Plan;
  state: LessonState;
  fresh: Set<string>; // ids that just changed, so they can light up
}) {
  const understood = new Set(state.understood);
  const planted = plan.misconceptions.filter((m) => state.planted.some((p) => p.id === m.id));

  return (
    <section aria-label="Tobi's brain map" className="rounded-3xl bg-night p-5 text-white">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-lg font-semibold">Tobi&apos;s brain map</h2>
        <p className="text-sm text-mist tabular-nums">
          {understood.size} of {plan.concepts.length} understood
        </p>
      </div>
      <div className="mt-3 h-1.5 rounded-full bg-night-2" aria-hidden="true">
        <div
          className="h-1.5 rounded-full bg-leaf-soft transition-[width] duration-700"
          style={{ width: `${(100 * understood.size) / plan.concepts.length}%` }}
        />
      </div>

      <ul className="mt-4 flex flex-wrap gap-2">
        {plan.concepts.map((c) =>
          understood.has(c.id) ? (
            <li
              key={c.id}
              className={`flex items-center gap-1.5 rounded-full bg-leaf-soft px-3 py-1.5 text-sm font-medium text-leaf-deep ${fresh.has(c.id) ? "light-up" : ""}`}
            >
              <Check />
              {c.label}
            </li>
          ) : (
            <li
              key={c.id}
              className="flex items-center gap-1.5 rounded-full border border-dashed border-dusk px-3 py-1.5 text-sm text-mist"
            >
              <span className="sr-only">Not taught yet: </span>
              {c.label}
            </li>
          ),
        )}
      </ul>

      {planted.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-2 border-t border-night-2 pt-3">
          {planted.map((m) =>
            state.caught.includes(m.id) ? (
              <li
                key={m.id}
                className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm text-dusk ${fresh.has(m.id) ? "light-up" : ""}`}
              >
                <span className="text-leaf-soft">
                  <Check />
                </span>
                <span className="line-through decoration-2">{m.label}</span>
                <span className="sr-only">(you caught this mistake)</span>
              </li>
            ) : (
              <li
                key={m.id}
                className={`flex items-center gap-1.5 rounded-full bg-sun px-3 py-1.5 text-sm font-medium text-sun-deep ${fresh.has(m.id) ? "light-up" : ""}`}
              >
                <span aria-hidden="true" className="font-bold">?</span>
                <span className="sr-only">Tobi believes: </span>
                {m.label}
              </li>
            ),
          )}
        </ul>
      )}

      <dl className="mt-4 grid gap-1.5 text-xs text-mist">
        <div className="flex items-center gap-2">
          <dt className="size-2.5 rounded-full bg-leaf-soft" />
          <dd>Understood</dd>
        </div>
        <div className="flex items-center gap-2">
          <dt className="size-2.5 rounded-full border border-dashed border-dusk" />
          <dd>Not taught yet</dd>
        </div>
        <div className="flex items-center gap-2">
          <dt className="size-2.5 rounded-full bg-sun" />
          <dd>Something Tobi believes. Is he right?</dd>
        </div>
      </dl>
    </section>
  );
}

function Check() {
  return (
    <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12l5 5 9-10" />
    </svg>
  );
}
