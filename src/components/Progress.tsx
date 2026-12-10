"use client";

import { useState } from "react";
import type { Report } from "@/lib/types";

// The start screen's progress card: recent scores as small bars, and a streak of days spent teaching Tobi.

const DAY_MS = 24 * 60 * 60 * 1000;

function dayKey(d: Date): string {
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

// Days in a row (ending today, or yesterday if not taught yet today) with at least one finished lesson
export function streak(history: Report[], now = new Date()): number {
  const days = new Set(history.map((r) => dayKey(new Date(r.finishedAt))));
  const cursor = new Date(now);
  if (!days.has(dayKey(cursor))) cursor.setTime(cursor.getTime() - DAY_MS);
  let count = 0;
  while (days.has(dayKey(cursor))) {
    count++;
    cursor.setTime(cursor.getTime() - DAY_MS);
  }
  return count;
}

export function Progress({ history }: { history: Report[] }) {
  const recent = history.slice(0, 10).reverse(); // oldest first, so the chart reads left to right
  const [now] = useState(() => Date.now()); // read the clock once, when the card first appears
  const days = streak(history, new Date(now));
  const taughtDays = new Set(history.map((r) => dayKey(new Date(r.finishedAt))));
  const week = Array.from({ length: 7 }, (_, i) => new Date(now - (6 - i) * DAY_MS));
  const [hover, setHover] = useState<number | null>(null);

  const W = 300;
  const H = 96;
  const gap = 6;
  const barW = Math.min(26, (W - gap * (recent.length - 1)) / Math.max(recent.length, 1));
  const shown = hover ?? recent.length - 1;

  return (
    <section aria-labelledby="progress-title" className="flex flex-col gap-4 rounded-3xl bg-white p-5 shadow-[0_1px_0_var(--color-line)]">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 id="progress-title" className="text-lg font-semibold">
            Your scores
          </h2>
          <p className="text-sm text-muted">
            {recent.length === 1 ? "Your first lesson" : `Your last ${recent.length} lessons`}
          </p>
        </div>
        <div className="text-end">
          <p className="flex items-center justify-end gap-1.5 text-2xl font-bold tabular-nums text-ink">
            <svg viewBox="0 0 24 24" className="size-5 text-violet" fill="currentColor" aria-hidden="true">
              <path d="M12 2c1 3.5 5 6 5 11a5 5 0 0 1-10 0c0-2.2 1-3.6 2-4.6.3 1.6 1.2 2.6 2.2 2.6C12 8 10.5 5 12 2z" />
            </svg>
            {days}
          </p>
          <p className="text-sm text-muted">day streak</p>
        </div>
      </div>

      {/* Score bars. Hover or focus a bar to see that lesson */}
      <div>
        <p className="mb-1 h-5 truncate text-sm" aria-hidden="true">
          <span className="font-semibold tabular-nums">{recent[shown]?.score}</span>
          <span className="text-muted"> · {recent[shown]?.title}</span>
        </p>
        <svg viewBox={`0 0 ${W} ${H}`} className="block h-24 w-full" preserveAspectRatio="xMinYMax meet" aria-hidden="true">
          <line x1={0} x2={W} y1={H - 0.5} y2={H - 0.5} stroke="var(--color-line)" strokeWidth={1} />
          <line x1={0} x2={W} y1={H / 2} y2={H / 2} stroke="var(--color-line)" strokeWidth={1} strokeDasharray="2 4" />
          {recent.map((r, i) => {
            const h = Math.max(4, (r.score / 100) * (H - 4));
            const x = i * (barW + gap);
            return (
              <g key={r.lessonId + r.finishedAt} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
                {/* A taller invisible target than the bar itself, so it's easy to hover */}
                <rect x={x - gap / 2} y={0} width={barW + gap} height={H} fill="transparent" />
                <path
                  d={`M${x},${H} V${H - h + 4} q0,-4 4,-4 h${barW - 8} q4,0 4,4 V${H} Z`}
                  fill={i === shown ? "var(--color-violet)" : "var(--color-violet-soft)"}
                />
              </g>
            );
          })}
        </svg>
        <ul className="sr-only">
          {recent.map((r) => (
            <li key={r.lessonId + r.finishedAt}>
              {r.title}: {r.score} out of 100, {new Date(r.finishedAt).toLocaleDateString()}
            </li>
          ))}
        </ul>
      </div>

      {/* The last seven days */}
      <div>
        <p className="sr-only">
          You taught Tobi on {week.filter((d) => taughtDays.has(dayKey(d))).length} of the last 7 days.
        </p>
        <ol className="grid grid-cols-7 gap-1.5" aria-hidden="true">
          {week.map((d) => {
            const on = taughtDays.has(dayKey(d));
            return (
              <li key={dayKey(d)} className="flex flex-col items-center gap-1">
                <span className={`grid size-7 place-items-center rounded-full ${on ? "bg-violet text-white" : "border-2 border-dashed border-line"}`}>
                  {on && (
                    <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M5 12l5 5 9-10" />
                    </svg>
                  )}
                </span>
                <span className="text-xs text-muted">{d.toLocaleDateString(undefined, { weekday: "narrow" })}</span>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
