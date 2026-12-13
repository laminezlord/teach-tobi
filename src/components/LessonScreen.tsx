"use client";

import { useEffect, useRef, useState } from "react";
import { BrainMap } from "@/components/BrainMap";
import { SettingsMenu } from "@/components/SettingsMenu";
import { Tobi } from "@/components/Tobi";
import { postJSON } from "@/lib/api";
import { isComplete, MAX_TURNS, studentTurns } from "@/lib/lesson";
import { language } from "@/lib/languages";
import { canListen, canSpeak, speak, stopSpeaking, useDictation } from "@/lib/speech";
import { loadFlag, saveFlag } from "@/lib/storage";
import { MESSAGE_MAX, type Lesson, type Message, type TurnResponse } from "@/lib/types";

export function LessonScreen({
  initial,
  onChange,
  onFinish,
  onLeave,
}: {
  initial: Lesson;
  onChange: (lesson: Lesson) => void;
  onFinish: (lesson: Lesson) => Promise<string | null>;
  onLeave: () => void;
}) {
  const [lesson, setLesson] = useState(initial);
  const [text, setText] = useState("");
  const [waiting, setWaiting] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // What to repeat if the student presses "Try again" after a failed request
  const [retry, setRetry] = useState<{ kind: "send"; text: string } | { kind: "hint" } | null>(null);
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const endRef = useRef<HTMLDivElement>(null);
  const [readAloud, setReadAloud] = useState(() => canSpeak() && loadFlag("readAloud"));
  const [micOk] = useState(canListen);
  const [voiceOk] = useState(canSpeak);

  const { plan, state, messages } = lesson;
  const lang = language(plan.language);
  const speechLang = lang.speech;
  const dictation = useDictation({ lang: speechLang, text, setText });

  useEffect(() => () => stopSpeaking(), []);

  function toggleReadAloud() {
    const on = !readAloud;
    setReadAloud(on);
    saveFlag("readAloud", on);
    if (!on) return stopSpeaking();
    const last = [...messages].reverse().find((m) => m.role === "tobi");
    if (last) speak(last.text, speechLang);
  }
  const turns = studentTurns(messages);
  const done = isComplete(lesson);
  const atLimit = turns >= MAX_TURNS;

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    endRef.current?.scrollIntoView({ block: "end", behavior: reduce ? "auto" : "smooth" });
  }, [messages.length, waiting]);

  async function send(again?: string) {
    const said = (again ?? text).trim().slice(0, MESSAGE_MAX);
    if (!said || waiting || atLimit) return;
    dictation.stop();
    const before = lesson;
    const asked: Lesson = { ...lesson, messages: [...lesson.messages, { role: "student", text: said }] };
    setLesson(asked);
    setText("");
    setError(null);
    setRetry(null);
    setWaiting(true);

    try {
      const data = await postJSON<TurnResponse>("/api/turn", { plan: asked.plan, messages: asked.messages, state: asked.state, demo: asked.demo });
      if (!data.ok) throw new Error(data.error);

      const notes: Message[] = [];
      if (data.caught.length) {
        const labels = data.caught.map((id) => plan.misconceptions.find((m) => m.id === id)?.label).filter(Boolean);
        notes.push({ role: "note", text: `You caught Tobi's mistake: ${labels.join(", ")}` });
      }
      if (data.newlyUnderstood.length) {
        const labels = data.newlyUnderstood.map((id) => plan.concepts.find((c) => c.id === id)?.label).filter(Boolean);
        notes.push({ role: "note", text: `Tobi understood: ${labels.join(", ")}` });
      }

      const next: Lesson = {
        ...asked,
        messages: [...asked.messages, ...notes, { role: "tobi", text: data.reply }],
        demo: asked.demo || data.demo, // once the AI drops out, finish the lesson with the built-in checker
        state: {
          understood: [...new Set([...asked.state.understood, ...data.newlyUnderstood])],
          caught: [...new Set([...asked.state.caught, ...data.caught])],
          planted: data.planted
            ? [...asked.state.planted, { id: data.planted, turn: studentTurns(asked.messages) }]
            : asked.state.planted,
        },
      };
      setLesson(next);
      if (readAloud) speak(data.reply, speechLang);
      setFresh(new Set([...data.newlyUnderstood, ...data.caught, ...(data.planted ? [data.planted] : [])]));
      onChange(next);
    } catch (e) {
      setLesson(before);
      setText(said);
      setRetry({ kind: "send", text: said });
      setError(e instanceof Error && e.message ? e.message : "Tobi didn't hear that. Try sending it again.");
    } finally {
      setWaiting(false);
    }
  }

  // "I'm stuck": Tobi asks an easier question about an idea that hasn't been taught yet
  async function askForHint() {
    if (waiting) return;
    setError(null);
    setRetry(null);
    setWaiting(true);
    try {
      const data = await postJSON<TurnResponse>("/api/turn", { plan, messages, state, demo: lesson.demo, stuck: true });
      if (!data.ok) throw new Error(data.error);
      const next: Lesson = {
        ...lesson,
        messages: [...messages, { role: "note", text: "You asked Tobi for an easier question" }, { role: "tobi", text: data.reply }],
        demo: lesson.demo || data.demo,
      };
      setLesson(next);
      if (readAloud) speak(data.reply, speechLang);
      onChange(next);
    } catch (e) {
      setRetry({ kind: "hint" });
      setError(e instanceof Error && e.message ? e.message : "Tobi couldn't think of a question. Try again.");
    } finally {
      setWaiting(false);
    }
  }

  async function finish() {
    setFinishing(true);
    setError(null);
    setRetry(null);
    const problem = await onFinish(lesson);
    if (problem) {
      setError(problem);
      setFinishing(false);
    }
  }

  return (
    <div dir={lang.dir} lang={lang.code} className="mx-auto flex min-h-dvh w-full max-w-6xl flex-col px-4 sm:px-5">
      <div className="sticky top-0 z-10 -mx-4 border-b border-line bg-paper px-4 sm:-mx-5 sm:px-5">
      <header className="flex items-center justify-between gap-3 py-3">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onLeave}
            aria-label="Back to start"
            className="grid size-10 shrink-0 place-items-center rounded-full bg-white text-ink shadow-[0_1px_0_var(--color-line)]"
          >
            <svg viewBox="0 0 24 24" className="size-5 rtl:-scale-x-100" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M15 18l-6-6 6-6" />
            </svg>
          </button>
          <div className="min-w-0">
            <h1 className="truncate text-lg font-semibold leading-tight">{plan.title}</h1>
            <p className="truncate text-sm text-muted">
              Teaching Tobi{plan.level !== "Other" ? `, ${plan.level}` : ""}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <SettingsMenu />
          {voiceOk && (
            <button
              type="button"
              onClick={toggleReadAloud}
              aria-pressed={readAloud}
              title={readAloud ? "Tobi reads aloud: on" : "Tobi reads aloud: off"}
              className="flex min-h-10 items-center gap-2 rounded-xl border-2 border-line bg-white px-3 text-sm font-semibold text-ink aria-pressed:border-violet aria-pressed:bg-violet-soft aria-pressed:text-violet-deep"
            >
              <SpeakerIcon on={readAloud} />
              <span className="sr-only sm:not-sr-only">Read aloud</span>
            </button>
          )}
          <button
            type="button"
            onClick={finish}
            disabled={turns === 0 || waiting || finishing}
            className="min-h-10 rounded-xl border-2 border-violet px-4 text-sm font-semibold text-violet disabled:opacity-40"
          >
            {finishing ? (
              "Writing report…"
            ) : (
              <>
                End<span className="max-sm:sr-only"> lesson</span>
              </>
            )}
          </button>
        </div>
      </header>
      {/* On phones the brain map folds away so the chat has room */}
      <details className="group pb-3 lg:hidden">
        <summary className="flex cursor-pointer list-none items-center justify-between rounded-2xl bg-night px-4 py-3 text-sm text-white">
          <span className="font-semibold">Tobi&apos;s brain map</span>
          <span className="flex items-center gap-2 text-mist tabular-nums">
            <span>
              {state.understood.length} of {plan.concepts.length} understood
            </span>
            <svg viewBox="0 0 24 24" className="size-4 transition group-open:rotate-180" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
              <path d="M6 9l6 6 6-6" />
            </svg>
          </span>
        </summary>
        <div className="mt-2 max-h-[60dvh] overflow-y-auto">
          <BrainMap plan={plan} state={state} fresh={fresh} heading={false} />
        </div>
      </details>
      </div>

      {lesson.demo && (
        <p className="mt-3 rounded-xl bg-violet-soft px-4 py-2.5 text-sm text-violet-deep">
          Demo mode: Tobi&apos;s AI isn&apos;t available right now, so this is a built-in photosynthesis lesson with a simple checker.
        </p>
      )}

      <div className="grid flex-1 gap-5 py-4 lg:grid-cols-[1fr_400px] lg:gap-8">
        <aside className="hidden lg:order-2 lg:block">
          <div className="lg:sticky lg:top-24">
            <BrainMap plan={plan} state={state} fresh={fresh} />
          </div>
        </aside>

        <section className="flex min-w-0 flex-col lg:order-1" aria-label="Lesson chat">
          <ol className="flex flex-1 flex-col gap-4 pb-4" aria-live="polite">
            {messages.map((m, i) => (
              <Bubble key={i} message={m} />
            ))}
            {waiting && (
              <li className="flex items-end gap-2.5">
                <Tobi mood="thinking" className="size-9 shrink-0" />
                <p className="think flex gap-1 rounded-2xl rounded-es-md bg-white px-4 py-3 text-xl text-violet shadow-[0_1px_0_var(--color-line)]">
                  <span>•</span>
                  <span>•</span>
                  <span>•</span>
                  <span className="sr-only">Tobi is thinking</span>
                </p>
              </li>
            )}
          </ol>

          {done && !waiting && (
            <div className="mb-4 flex flex-col items-start gap-3 rounded-2xl bg-leaf-soft p-5 text-leaf-deep">
              <p className="font-semibold">Tobi gets it now. You taught every idea and caught his mistakes.</p>
              <button
                type="button"
                onClick={finish}
                disabled={finishing}
                className="min-h-12 rounded-xl bg-leaf-deep px-5 font-semibold text-white disabled:opacity-50"
              >
                {finishing ? "Writing report…" : "See your report"}
              </button>
            </div>
          )}

          <div ref={endRef} className="scroll-mb-40" />

          <form
            className="sticky bottom-0 -mx-4 mt-auto border-t border-line bg-paper px-4 pb-4 pt-3 sm:-mx-0 sm:rounded-t-2xl sm:border-x sm:px-3"
            onSubmit={(e) => {
              e.preventDefault();
              void send();
            }}
          >
            {(error || dictation.problem) && (
              <div role="alert" className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl bg-flood/10 px-3 py-2 text-sm text-flood-deep">
                <span>{error ?? dictation.problem}</span>
                {error && retry && (
                  <button
                    type="button"
                    onClick={() => (retry.kind === "send" ? send(retry.text) : askForHint())}
                    disabled={waiting}
                    className="min-h-9 rounded-lg bg-flood px-3 font-semibold text-white disabled:opacity-50"
                  >
                    Try again
                  </button>
                )}
              </div>
            )}
            {atLimit && !done && (
              <div className="mb-2 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-violet-soft px-4 py-3 text-violet-deep">
                <p>That&apos;s {MAX_TURNS} explanations, the most for one lesson. Time to see how you did.</p>
                <button
                  type="button"
                  onClick={finish}
                  disabled={finishing}
                  className="min-h-10 rounded-xl bg-violet px-4 font-semibold text-white disabled:opacity-50"
                >
                  {finishing ? "Writing report…" : "See your report"}
                </button>
              </div>
            )}
            {!done && !atLimit && state.understood.length < plan.concepts.length && (
              <button
                type="button"
                onClick={askForHint}
                disabled={waiting}
                className="mb-2 inline-flex min-h-9 items-center gap-1.5 rounded-full border border-line bg-white px-3.5 text-sm font-medium text-violet-deep hover:border-violet disabled:opacity-50"
              >
                <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17.5h.01" />
                  <circle cx="12" cy="12" r="9.5" />
                </svg>
                I&apos;m stuck
              </button>
            )}
            <div className="flex items-end gap-2">
              <label className="sr-only" htmlFor="explain">
                Explain it to Tobi
              </label>
              <textarea
                id="explain"
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    void send();
                  }
                }}
                rows={2}
                disabled={atLimit}
                maxLength={MESSAGE_MAX}
                placeholder={dictation.listening ? "Listening… say it out loud" : "Explain it to Tobi…"}
                className="max-h-40 min-h-12 flex-1 resize-none rounded-2xl border-2 border-line bg-white px-4 py-3 leading-snug placeholder:text-hint focus:border-violet focus:outline-none focus:ring-4 focus:ring-violet/30 focus-visible:outline-none"
              />
              {micOk && (
                <button
                  type="button"
                  onClick={dictation.listening ? dictation.stop : dictation.start}
                  aria-pressed={dictation.listening}
                  aria-label={dictation.listening ? "Stop listening" : "Speak to Tobi"}
                  title={dictation.listening ? "Stop listening" : "Speak to Tobi"}
                  className="relative grid size-12 shrink-0 place-items-center rounded-2xl border-2 border-line bg-white text-violet aria-pressed:border-flood aria-pressed:bg-flood aria-pressed:text-white"
                >
                  {dictation.listening && (
                    <span className="absolute inset-0 animate-ping rounded-2xl bg-flood/40 motion-reduce:hidden" aria-hidden="true" />
                  )}
                  <MicIcon />
                </button>
              )}
              <button
                type="submit"
                disabled={!text.trim() || waiting || atLimit}
                className="min-h-12 rounded-2xl bg-violet px-5 font-semibold text-white disabled:opacity-40"
              >
                Send
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}

function Bubble({ message }: { message: Message }) {
  if (message.role === "note") {
    return (
      <li className="self-center rounded-full bg-leaf-soft px-4 py-1.5 text-center text-sm font-medium text-leaf-deep">
        {message.text}
      </li>
    );
  }
  if (message.role === "student") {
    return (
      <li className="max-w-[85%] self-end whitespace-pre-wrap rounded-2xl rounded-ee-md bg-violet px-4 py-3 leading-relaxed text-white">
        <span className="sr-only">You: </span>
        {message.text}
      </li>
    );
  }
  return (
    <li className="flex max-w-[90%] items-end gap-2.5">
      <Tobi className="size-9 shrink-0" />
      <p className="whitespace-pre-wrap rounded-2xl rounded-es-md bg-white px-4 py-3 leading-relaxed shadow-[0_1px_0_var(--color-line)]">
        <span className="sr-only">Tobi: </span>
        {message.text}
      </p>
    </li>
  );
}

function MicIcon() {
  return (
    <svg viewBox="0 0 24 24" className="relative size-5" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
    </svg>
  );
}

function SpeakerIcon({ on }: { on: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 9v6h4l5 4V5L8 9H4z" />
      {on ? <path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" /> : <path d="M17 9l5 6M22 9l-5 6" />}
    </svg>
  );
}
