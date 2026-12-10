"use client";

import { useId } from "react";
import type { LessonState, Plan } from "@/lib/types";

// Tobi's brain map: the topic in the middle, the key ideas around it.
// An idea glows once the student has taught it. Wrong ideas Tobi believes hang off the map in yellow,
// and get struck through once the student catches them. In the final report, missed ones turn red.

const W = 400;
const H = 322;
const CX = 200;
const CY = 172;
const RX = 138;
const RY = 118;
const NODE_R = 48;
const CENTRE_R = 52;
// Wrong ideas sit in the top corners, which the ring of ideas leaves free
const WRONG_SLOTS = [
  { x: 328, y: 32 },
  { x: 72, y: 32 },
];
const PILL_W = 134;
const PILL_H = 46;

export function BrainMap({
  plan,
  state,
  fresh = new Set(),
  final = false,
  title = "Tobi's brain map",
  heading = true,
}: {
  plan: Plan;
  state: LessonState;
  fresh?: Set<string>; // ids that just changed, so they can light up
  final?: boolean; // the lesson is over: show mistakes the student missed in red
  title?: string;
  heading?: boolean; // hide the title row when something around the map already shows it
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const understood = new Set(state.understood);
  const caught = new Set(state.caught);
  const planted = plan.misconceptions.filter((m) => state.planted.some((p) => p.id === m.id));
  const missed = planted.filter((m) => !caught.has(m.id));

  const nodes = plan.concepts.map((c, i) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / plan.concepts.length;
    return { ...c, x: CX + RX * Math.cos(a), y: CY + RY * Math.sin(a), on: understood.has(c.id) };
  });

  return (
    <section aria-label={title} className="rounded-3xl bg-night p-5 text-white">
      {heading && (
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-lg font-semibold">{title}</h2>
          <p className="text-sm text-mist tabular-nums">
            {understood.size} of {plan.concepts.length} understood
          </p>
        </div>
      )}
      <div className={`${heading ? "mt-3" : ""} h-1.5 rounded-full bg-night-2`} aria-hidden="true">
        <div
          className="h-1.5 rounded-full bg-leaf-soft transition-[width] duration-700 motion-reduce:transition-none"
          style={{ width: `${(100 * understood.size) / plan.concepts.length}%` }}
        />
      </div>

      {/* The picture is for sighted users; the list below says the same thing for screen readers */}
      <svg viewBox={`0 0 ${W} ${H}`} className="mt-3 block h-auto w-full" aria-hidden="true" focusable="false">
        <defs>
          <filter id={`glow${uid}`} x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="6" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <radialGradient id={`core${uid}`} cx="50%" cy="40%" r="65%">
            <stop offset="0%" stopColor="#7b61ff" />
            <stop offset="100%" stopColor="#5b3fd9" />
          </radialGradient>
        </defs>

        {/* Links from the topic to each idea */}
        {nodes.map((n) => {
          const [x1, y1, x2, y2] = edge(CX, CY, CENTRE_R, n.x, n.y, NODE_R);
          return n.on ? (
            <line
              key={`l${n.id}`}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              pathLength={1}
              stroke="#d9f5e5"
              strokeWidth={3}
              strokeLinecap="round"
              className={fresh.has(n.id) ? "map-draw" : undefined}
            />
          ) : (
            <line key={`l${n.id}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#3b4170" strokeWidth={2} strokeDasharray="4 6" />
          );
        })}

        {/* Links from each wrong idea to the idea it's about */}
        {planted.map((m, i) => {
          const slot = WRONG_SLOTS[i];
          const target = nodes.find((n) => n.id === m.concept);
          const [tx, ty, tr] = target ? [target.x, target.y, NODE_R] : [CX, CY, CENTRE_R];
          const [x1, y1, x2, y2] = edge(slot.x, slot.y + PILL_H / 2 - 4, 0, tx, ty, tr + 4);
          const isCaught = caught.has(m.id);
          const colour = isCaught ? "#3b4170" : final ? "#ff8a80" : "#ffe45c";
          return (
            <line key={`w${m.id}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke={colour} strokeWidth={2} strokeDasharray="2 5" strokeLinecap="round" />
          );
        })}

        {/* The topic */}
        <g>
          <circle cx={CX} cy={CY} r={CENTRE_R} fill={`url(#core${uid})`} />
          <circle cx={CX} cy={CY} r={CENTRE_R + 6} fill="none" stroke="#5b3fd9" strokeOpacity={0.35} strokeWidth={2} />
          <Label text={plan.title} x={CX} y={CY} max={11} lines={3} size={13.5} weight={700} fill="#ffffff" />
        </g>

        {/* The key ideas */}
        {nodes.map((n) => (
          <g key={n.id} className={fresh.has(n.id) ? "map-pop" : undefined}>
            {n.on && fresh.has(n.id) && (
              <circle cx={n.x} cy={n.y} r={NODE_R} fill="none" stroke="#d9f5e5" strokeWidth={3} className="map-ring" />
            )}
            <circle
              cx={n.x}
              cy={n.y}
              r={NODE_R}
              fill={n.on ? "#d9f5e5" : "#151a44"}
              stroke={n.on ? "#7ee2a8" : "#9da1c4"}
              strokeWidth={n.on ? 2.5 : 1.5}
              strokeDasharray={n.on ? undefined : "4 4"}
              filter={n.on ? `url(#glow${uid})` : undefined}
              opacity={final && !n.on ? 0.75 : 1}
            />
            <Label text={n.label} x={n.x} y={n.y} max={12} lines={3} size={12.5} weight={n.on ? 600 : 400} fill={n.on ? "#11603a" : "#c9cbe3"} />
            {n.on && (
              <g transform={`translate(${n.x + NODE_R * 0.68} ${n.y - NODE_R * 0.72})`}>
                <circle r={9} fill="#1f9d5c" stroke="#0b0e2a" strokeWidth={2} />
                <path d="M-4 0l3 3 5-6" stroke="#fff" strokeWidth={2.2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </g>
            )}
          </g>
        ))}

        {/* Tobi's wrong ideas */}
        {planted.map((m, i) => {
          const slot = WRONG_SLOTS[i];
          const isCaught = caught.has(m.id);
          const isMissed = final && !isCaught;
          const fill = isCaught ? "#151a44" : isMissed ? "#c8372f" : "#ffe45c";
          const text = isCaught ? "#9da1c4" : isMissed ? "#ffffff" : "#5c4a00";
          const lines = wrap(m.label, 18, 2);
          return (
            <g key={m.id} className={fresh.has(m.id) ? "map-pop" : undefined}>
              <rect
                x={slot.x - PILL_W / 2}
                y={slot.y - PILL_H / 2}
                width={PILL_W}
                height={PILL_H}
                rx={14}
                fill={fill}
                stroke={isCaught ? "#3b4170" : "none"}
                strokeDasharray={isCaught ? "4 4" : undefined}
              />
              <Label text={m.label} x={slot.x + 7} y={slot.y} max={18} lines={2} size={11.5} weight={600} fill={text} />
              {isCaught &&
                lines.map((line, li) => {
                  const half = Math.min(line.length * 3.2, PILL_W / 2 - 22);
                  const ly = slot.y + (li - (lines.length - 1) / 2) * 11.5 * 1.2;
                  return (
                    <line key={li} x1={slot.x + 7 - half} x2={slot.x + 7 + half} y1={ly} y2={ly} stroke="#9da1c4" strokeWidth={1.6} />
                  );
                })}
              <g transform={`translate(${slot.x - PILL_W / 2 + 13} ${slot.y})`}>
                {isCaught ? (
                  <>
                    <circle r={8} fill="#1f9d5c" />
                    <path d="M-3.5 0l2.5 2.5 4.5-5" stroke="#fff" strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
                  </>
                ) : isMissed ? (
                  <path d="M-4 -4l8 8M4 -4l-8 8" stroke="#fff" strokeWidth={2.4} strokeLinecap="round" />
                ) : (
                  <text textAnchor="middle" dominantBaseline="central" fontSize={15} fontWeight={800} fill="#5c4a00">
                    ?
                  </text>
                )}
              </g>
            </g>
          );
        })}
      </svg>

      <ul className="sr-only">
        {plan.concepts.map((c) => (
          <li key={c.id}>
            {c.label}: {understood.has(c.id) ? "understood" : "not taught yet"}
          </li>
        ))}
        {planted.map((m) => (
          <li key={m.id}>
            Wrong idea Tobi said, {m.label}:{" "}
            {caught.has(m.id) ? "you caught this mistake" : final ? "you missed this mistake" : "Tobi still believes this"}
          </li>
        ))}
      </ul>

      <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs text-mist" aria-hidden="true">
        <div className="flex items-center gap-2">
          <dt className="size-2.5 shrink-0 rounded-full bg-leaf-soft shadow-[0_0_8px_#7ee2a8]" />
          <dd>Understood</dd>
        </div>
        <div className="flex items-center gap-2">
          <dt className="size-2.5 shrink-0 rounded-full border border-dashed border-dusk" />
          <dd>Not taught yet</dd>
        </div>
        {final ? (
          missed.length > 0 && (
            <div className="col-span-2 flex items-center gap-2">
              <dt className="size-2.5 shrink-0 rounded-full bg-[#ff8a80]" />
              <dd>A mistake of Tobi&apos;s you missed</dd>
            </div>
          )
        ) : (
          <div className="col-span-2 flex items-center gap-2">
            <dt className="size-2.5 shrink-0 rounded-full bg-sun" />
            <dd>Something Tobi believes. Is he right?</dd>
          </div>
        )}
      </dl>
    </section>
  );
}

// Text centred on a point, wrapped onto a few short lines
function Label({
  text,
  x,
  y,
  max,
  lines,
  size,
  weight,
  fill,
}: {
  text: string;
  x: number;
  y: number;
  max: number;
  lines: number;
  size: number;
  weight: number;
  fill: string;
}) {
  // A long single word ("Photosynthesis") shrinks to fit rather than being cut off
  const longest = Math.max(...text.split(/\s+/).map((w) => w.length));
  if (longest > max && longest <= max * 1.5) {
    size = (size * max) / longest;
    max = longest;
  }
  const rows = wrap(text, max, lines);
  const lh = size * 1.2;
  return (
    <text x={x} textAnchor="middle" fontSize={size} fontWeight={weight} fill={fill} fontFamily="var(--font-sans)">
      {rows.map((row, i) => (
        <tspan key={i} x={x} y={y + (i - (rows.length - 1) / 2) * lh} dominantBaseline="central">
          {row}
        </tspan>
      ))}
    </text>
  );
}

// Break a label into lines of at most `max` characters, cutting off with an ellipsis if needed
export function wrap(text: string, max: number, lines: number): string[] {
  const out: string[] = [];
  let current = "";
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const piece = word.length > max ? `${word.slice(0, max - 1)}…` : word;
    if (!current) current = piece;
    else if (current.length + 1 + piece.length <= max) current += ` ${piece}`;
    else {
      out.push(current);
      current = piece;
    }
  }
  if (current) out.push(current);
  if (out.length > lines) {
    const kept = out.slice(0, lines);
    kept[lines - 1] = `${kept[lines - 1].slice(0, max - 1).replace(/\s+$/, "")}…`;
    return kept;
  }
  return out;
}

// A line between two circles, stopping at their edges
function edge(x1: number, y1: number, r1: number, x2: number, y2: number, r2: number): [number, number, number, number] {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const d = Math.hypot(dx, dy) || 1;
  return [x1 + (dx / d) * r1, y1 + (dy / d) * r1, x2 - (dx / d) * r2, y2 - (dy / d) * r2];
}
