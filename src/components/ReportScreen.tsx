"use client";

import { useEffect, useRef, useState } from "react";
import { BrainMap } from "@/components/BrainMap";
import { SettingsMenu } from "@/components/SettingsMenu";
import { Tobi } from "@/components/Tobi";
import { language } from "@/lib/languages";
import type { LessonState, Plan, Report } from "@/lib/types";

export function ReportScreen({
  report,
  map,
  onAgain,
  onNew,
}: {
  report: Report;
  map?: { plan: Plan; state: LessonState }; // the lesson's brain map, in its final state
  onAgain: () => void;
  onNew: () => void;
}) {
  const lang = language(report.language);
  const shown = useCountUp(report.score);
  const card = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState<"download" | "share" | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  const fileName = `teach-tobi-${report.title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "") || "report"}.png`;
  const shareText = `I taught Tobi "${report.title}" and scored ${report.score}/100: ${report.taught} of ${report.totalConcepts} ideas taught${report.planted ? `, ${report.caught} of ${report.planted} mistakes caught` : ""}.`;

  async function picture(): Promise<string> {
    const { toPng } = await import("html-to-image");
    return toPng(card.current!, { pixelRatio: 2, backgroundColor: "#f5f6fb", cacheBust: true });
  }

  async function download() {
    setBusy("download");
    setStatus(null);
    try {
      const a = document.createElement("a");
      a.href = await picture();
      a.download = fileName;
      a.click();
      setStatus("Report saved as a picture.");
    } catch {
      setStatus("Couldn't make the picture. Try again, or take a screenshot.");
    } finally {
      setBusy(null);
    }
  }

  async function share() {
    setBusy("share");
    setStatus(null);
    const url = window.location.origin;
    try {
      if (navigator.share) {
        // Share the picture where the device allows files, otherwise just the words and link
        let files: File[] | undefined;
        try {
          const blob = await (await fetch(await picture())).blob();
          const file = new File([blob], fileName, { type: "image/png" });
          if (navigator.canShare?.({ files: [file] })) files = [file];
        } catch {
          files = undefined;
        }
        await navigator.share({ title: "My Teach Tobi report", text: shareText, url, ...(files ? { files } : {}) });
      } else {
        await navigator.clipboard.writeText(`${shareText} ${url}`);
        setStatus("Copied to your clipboard. Paste it anywhere to share.");
      }
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError")) setStatus("Sharing didn't work here. Try Download report instead.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div dir={lang.dir} lang={lang.code} className="mx-auto w-full max-w-3xl px-5 pb-16">
      <header className="flex items-center justify-between gap-3 py-5">
        <span className="flex items-center gap-2.5">
          <Tobi mood="happy" className="size-9" />
          <span className="text-xl font-bold tracking-tight">Teach Tobi</span>
        </span>
        <SettingsMenu />
      </header>

      <main className="flex flex-col gap-8 pt-4">
        {/* Everything in this card goes into the downloaded picture */}
        <div ref={card} className="-mx-3 flex flex-col gap-8 rounded-3xl bg-paper px-3 py-3">
          <section>
            <p className="text-muted">
              Understanding report{report.level !== "Other" ? `, ${report.level}` : ""}
            </p>
            <h1 className="mt-1 text-4xl font-bold tracking-tight sm:text-5xl">{report.title}</h1>
          </section>

          <section className="grid gap-4 sm:grid-cols-[auto_1fr] sm:items-center sm:gap-8">
            <p dir="ltr" className="flex items-baseline gap-1 text-violet">
              <span className="sr-only">Score: {report.score} out of 100</span>
              {/* Fixed width, so the count-up doesn't push anything around */}
              <span aria-hidden="true" className="inline-block min-w-[3ch] text-end text-[6.5rem] font-bold leading-none tracking-[-0.05em] tabular-nums">
                {shown}
              </span>
              <span aria-hidden="true" className="text-2xl font-semibold text-muted">
                /100
              </span>
            </p>
            <dl className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-white p-4">
                <dt className="text-sm text-muted">Ideas taught</dt>
                <dd className="mt-1 text-2xl font-bold tabular-nums">
                  {report.taught} of {report.totalConcepts}
                </dd>
              </div>
              <div className="rounded-2xl bg-white p-4">
                <dt className="text-sm text-muted">Mistakes caught</dt>
                <dd className="mt-1 text-2xl font-bold tabular-nums">
                  {report.planted === 0 ? "None made" : `${report.caught} of ${report.planted}`}
                </dd>
              </div>
            </dl>
          </section>

          <p className="text-lg leading-relaxed">{report.summary}</p>

          {map && <BrainMap plan={map.plan} state={map.state} final title="What Tobi learned" />}

          {report.strengths.length > 0 && (
            <section className="flex flex-col gap-3">
              <h2 className="text-xl font-semibold">What you did well</h2>
              <ul className="flex flex-col gap-2">
                {report.strengths.map((s) => (
                  <li key={s} className="flex gap-3 rounded-2xl bg-leaf-soft px-4 py-3 text-leaf-deep">
                    <svg viewBox="0 0 24 24" className="mt-1 size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M5 12l5 5 9-10" />
                    </svg>
                    {s}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {report.revise.length > 0 && (
            <section className="flex flex-col gap-3">
              <h2 className="text-xl font-semibold">Revise next</h2>
              <ul className="flex flex-col gap-2">
                {report.revise.map((r) => (
                  <li key={r.label + r.detail} className="rounded-2xl border border-line bg-white px-4 py-3">
                    <p className="font-semibold">{r.label}</p>
                    <p className="mt-0.5 leading-relaxed text-muted">{r.detail}</p>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={download}
              disabled={busy !== null}
              className="flex min-h-12 items-center justify-center gap-2 rounded-2xl border-2 border-line bg-white px-4 font-semibold text-ink hover:border-violet disabled:opacity-50"
            >
              <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />
              </svg>
              {busy === "download" ? "Saving…" : "Download report"}
            </button>
            <button
              type="button"
              onClick={share}
              disabled={busy !== null}
              className="flex min-h-12 items-center justify-center gap-2 rounded-2xl border-2 border-line bg-white px-4 font-semibold text-ink hover:border-violet disabled:opacity-50"
            >
              <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="18" cy="5" r="2.5" />
                <circle cx="6" cy="12" r="2.5" />
                <circle cx="18" cy="19" r="2.5" />
                <path d="M8.2 10.8l7.6-4.4M8.2 13.2l7.6 4.4" />
              </svg>
              {busy === "share" ? "Getting ready…" : "Share"}
            </button>
          </div>
          <p role="status" className="min-h-6 text-center text-sm text-muted">
            {status}
          </p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={onAgain}
              className="min-h-14 flex-1 rounded-2xl bg-violet px-6 text-lg font-semibold text-white shadow-[0_4px_0_var(--color-violet-deep)]"
            >
              Teach it again
            </button>
            <button
              type="button"
              onClick={onNew}
              className="min-h-14 flex-1 rounded-2xl border-2 border-violet px-6 text-lg font-semibold text-violet"
            >
              Teach a new topic
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}

// Counts from 0 up to the score over about a second, easing out. Jumps straight there if motion is reduced.
function useCountUp(target: number): number {
  const [value, setValue] = useState(0);
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    const start = performance.now();
    const duration = reduce ? 0 : 1200;
    const tick = (now: number) => {
      const t = duration ? Math.min(1, (now - start) / duration) : 1;
      setValue(Math.round(target * (1 - Math.pow(1 - t, 3))));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target]);
  return value;
}
