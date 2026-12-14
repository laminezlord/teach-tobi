"use client";

import { useState } from "react";
import { Progress } from "@/components/Progress";
import { SettingsMenu } from "@/components/SettingsMenu";
import { Tobi } from "@/components/Tobi";
import { LANGUAGES } from "@/lib/languages";
import { saveLanguage } from "@/lib/storage";
import { LEVELS, TOPIC_MAX, type Lesson, type Report } from "@/lib/types";

const EXAMPLES = ["Photosynthesis", "Supply and demand", "Newton's laws of motion", "The causes of World War I", "Pythagoras' theorem"];

export function StartScreen({
  initial,
  error,
  inProgress,
  history,
  onStart,
  onResume,
}: {
  initial: { topic: string; level: string; lang: string };
  error?: string;
  inProgress: Lesson | null;
  history: Report[];
  onStart: (topic: string, level: string, language: string) => void;
  onResume: () => void;
}) {
  const [topic, setTopic] = useState(initial.topic);
  const [level, setLevel] = useState<string>(initial.level);
  const [lang, setLang] = useState<string>(initial.lang);
  const ready = topic.trim().length >= 2;

  return (
    <div className="mx-auto w-full max-w-6xl px-5 pb-16">
      <header className="flex items-center justify-between gap-3 py-5">
        <span className="flex items-center gap-2.5">
          <Tobi className="size-9" />
          <span className="text-xl font-bold tracking-tight">Teach Tobi</span>
        </span>
        <SettingsMenu />
      </header>

      <main className="grid gap-10 pt-4 lg:grid-cols-[1.1fr_1fr] lg:gap-16 lg:pt-12">
        <section className="flex flex-col gap-6">
          <h1 className="text-[3.25rem] font-bold leading-[1.02] tracking-[-0.035em] sm:text-7xl">
            Don&apos;t study it.
            <br />
            Teach it.
          </h1>
          <p className="max-w-[44ch] text-lg leading-relaxed text-muted">
            Tobi is an AI classmate who doesn&apos;t get it yet. Explain any topic to him, catch the
            mistakes he makes on purpose, and find out what you really understand before the exam does.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              data-demo
              onClick={() => onStart("Photosynthesis", "GCSE", lang)}
              className="inline-flex min-h-14 items-center gap-2.5 rounded-2xl bg-ink px-6 text-lg font-semibold text-white shadow-[0_4px_0_#000] transition active:translate-y-1 active:shadow-none motion-reduce:transition-none"
            >
              <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden="true">
                <path d="M8 5.5v13a1 1 0 0 0 1.5.9l10-6.5a1 1 0 0 0 0-1.7l-10-6.5A1 1 0 0 0 8 5.5z" />
              </svg>
              Try a 2-minute demo
            </button>
            <span className="text-sm text-muted">Teach Tobi GCSE photosynthesis, no setup.</span>
          </div>
          <ul className="flex flex-col gap-2 border-s-4 border-violet-soft ps-4" aria-label="Why teaching works better than rereading">
            <li>
              <strong className="font-semibold">Rereading feels like learning</strong>{" "}
              <span className="text-muted">because the words look familiar. Explaining makes you rebuild the idea yourself.</span>
            </li>
            <li>
              <strong className="font-semibold">Gaps show up straight away.</strong>{" "}
              <span className="text-muted">If you can&apos;t explain a step, you&apos;ve found exactly what to revise.</span>
            </li>
            <li>
              <strong className="font-semibold">Catching a mistake</strong>{" "}
              <span className="text-muted">checks you know why the right answer is right, not just what it is.</span>
            </li>
          </ul>
          <ol className="mt-2 flex flex-col gap-4">
            {[
              ["Pick a topic", "Anything you're revising. Tobi starts out knowing nothing."],
              ["Teach Tobi", "Explain it in your own words. His brain map fills in as he gets it."],
              ["Catch his mistakes", "Tobi slips in classic wrong ideas. Spot them and correct him."],
              ["Get your report", "See what landed, what you missed and what to revise next."],
            ].map(([title, text], i) => (
              <li key={title} className="flex gap-4">
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-violet-soft text-sm font-bold text-violet-deep">
                  {i + 1}
                </span>
                <p className="pt-0.5 leading-relaxed">
                  <strong className="font-semibold">{title}.</strong> <span className="text-muted">{text}</span>
                </p>
              </li>
            ))}
          </ol>
        </section>

        <section className="flex flex-col gap-6">
          {inProgress && (
            <div className="flex items-center justify-between gap-4 rounded-2xl border border-violet/30 bg-violet-soft px-5 py-4">
              <p>
                <span className="text-sm text-muted">Lesson in progress</span>
                <br />
                <strong className="font-semibold">{inProgress.plan.title}</strong>
              </p>
              <button
                type="button"
                onClick={onResume}
                className="min-h-11 shrink-0 rounded-xl bg-violet px-5 font-semibold text-white"
              >
                Continue
              </button>
            </div>
          )}

          <form
            className="flex flex-col gap-5 rounded-3xl bg-white p-6 shadow-[0_1px_0_var(--color-line),0_12px_40px_-20px_rgb(27_31_59/0.25)]"
            onSubmit={(e) => {
              e.preventDefault();
              if (ready) onStart(topic.trim(), level, lang);
            }}
          >
            <label className="flex flex-col gap-2">
              <span className="text-lg font-semibold">What are you revising?</span>
              <input
                name="topic"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                maxLength={TOPIC_MAX}
                placeholder="e.g. Photosynthesis"
                className="min-h-14 rounded-xl border-2 border-line px-4 text-lg placeholder:text-hint focus:border-violet focus:outline-none focus:ring-4 focus:ring-violet/30 focus-visible:outline-none"
              />
            </label>

            <div className="flex flex-wrap gap-2" aria-label="Example topics">
              {EXAMPLES.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTopic(t)}
                  className="rounded-full border border-line px-3 py-1.5 text-sm text-muted hover:border-violet hover:text-violet"
                >
                  {t}
                </button>
              ))}
            </div>

            <fieldset className="flex flex-col gap-2">
              <legend className="mb-2 font-semibold">Your exam</legend>
              <div className="flex flex-wrap gap-2">
                {LEVELS.map((l) => (
                  <label
                    key={l}
                    className="cursor-pointer rounded-xl border-2 border-line px-3.5 py-2 text-sm font-medium has-[:checked]:border-violet has-[:checked]:bg-violet has-[:checked]:text-white has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-violet"
                  >
                    <input
                      type="radio"
                      name="level"
                      value={l}
                      checked={level === l}
                      onChange={() => setLevel(l)}
                      className="sr-only"
                    />
                    {l === "Other" ? "Other / none" : l}
                  </label>
                ))}
              </div>
            </fieldset>

            <label className="flex flex-col gap-2">
              <span className="font-semibold">Tobi learns in</span>
              <span className="relative">
                <select
                  name="lang"
                  value={lang}
                  onChange={(e) => {
                    setLang(e.target.value);
                    saveLanguage(e.target.value);
                  }}
                  className="min-h-12 w-full appearance-none rounded-xl border-2 border-line bg-white px-4 pe-10 font-medium focus:border-violet focus:outline-none focus:ring-4 focus:ring-violet/30 focus-visible:outline-none"
                >
                  {LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code} lang={l.code}>
                      {l.code === "en" ? l.native : `${l.native} (${l.name})`}
                    </option>
                  ))}
                </select>
                <svg viewBox="0 0 24 24" className="pointer-events-none absolute end-3.5 top-1/2 size-5 -translate-y-1/2 text-muted" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
                  <path d="M6 9l6 6 6-6" />
                </svg>
              </span>
            </label>

            {error && (
              <p role="alert" className="rounded-xl bg-flood/10 px-4 py-3 text-flood-deep">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={!ready}
              className="min-h-14 rounded-2xl bg-violet px-6 text-lg font-semibold text-white shadow-[0_4px_0_var(--color-violet-deep)] transition active:translate-y-1 active:shadow-none disabled:opacity-50"
            >
              Start teaching
            </button>
          </form>

          {history.length > 0 && <Progress history={history} />}

          {history.length > 0 && (
            <section className="flex flex-col gap-3">
              <h2 className="text-lg font-semibold">Your past lessons</h2>
              <ul className="flex flex-col divide-y divide-line rounded-2xl bg-white">
                {history.slice(0, 6).map((r) => (
                  <li key={r.lessonId + r.finishedAt} className="flex items-center justify-between gap-3 px-5 py-3">
                    <p>
                      <span className="font-medium">{r.title}</span>
                      <br />
                      <span className="text-sm text-muted">
                        {r.level === "Other" ? "" : `${r.level}, `}
                        {new Date(r.finishedAt).toLocaleDateString()}
                      </span>
                    </p>
                    <p className="text-2xl font-bold text-violet tabular-nums">{r.score}</p>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </section>
      </main>
    </div>
  );
}
