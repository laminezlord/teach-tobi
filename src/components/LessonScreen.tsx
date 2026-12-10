"use client";

import { useEffect, useRef, useState } from "react";
import { BrainMap } from "@/components/BrainMap";
import { Tobi } from "@/components/Tobi";
import { isComplete, studentTurns } from "@/lib/lesson";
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
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const endRef = useRef<HTMLDivElement>(null);

  const { plan, state, messages } = lesson;
  const turns = studentTurns(messages);
  const done = isComplete(lesson);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    endRef.current?.scrollIntoView({ block: "end", behavior: reduce ? "auto" : "smooth" });
  }, [messages.length, waiting]);

  async function send() {
    const said = text.trim().slice(0, MESSAGE_MAX);
    if (!said || waiting) return;
    const before = lesson;
    const asked: Lesson = { ...lesson, messages: [...lesson.messages, { role: "student", text: said }] };
    setLesson(asked);
    setText("");
    setError(null);
    setWaiting(true);

    try {
      const res = await fetch("/api/turn", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: asked.plan, messages: asked.messages, state: asked.state }),
      });
      const data = (await res.json()) as TurnResponse;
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
        state: {
          understood: [...new Set([...asked.state.understood, ...data.newlyUnderstood])],
          caught: [...new Set([...asked.state.caught, ...data.caught])],
          planted: data.planted
            ? [...asked.state.planted, { id: data.planted, turn: studentTurns(asked.messages) }]
            : asked.state.planted,
        },
      };
      setLesson(next);
      setFresh(new Set([...data.newlyUnderstood, ...data.caught, ...(data.planted ? [data.planted] : [])]));
      onChange(next);
    } catch (e) {
      setLesson(before);
      setText(said);
      setError(e instanceof Error && e.message ? e.message : "Tobi didn't hear that. Try sending it again.");
    } finally {
      setWaiting(false);
    }
  }

  async function finish() {
    setFinishing(true);
    setError(null);
    const problem = await onFinish(lesson);
    if (problem) {
      setError(problem);
      setFinishing(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-6xl flex-col px-4 sm:px-5">
      <div className="sticky top-0 z-10 -mx-4 border-b border-line bg-paper px-4 sm:-mx-5 sm:px-5">
      <header className="flex items-center justify-between gap-3 py-3">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onLeave}
            aria-label="Back to start"
            className="grid size-10 shrink-0 place-items-center rounded-full bg-white text-ink shadow-[0_1px_0_var(--color-line)]"
          >
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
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
        <button
          type="button"
          onClick={finish}
          disabled={turns === 0 || waiting || finishing}
          className="min-h-10 shrink-0 rounded-xl border-2 border-violet px-4 text-sm font-semibold text-violet disabled:opacity-40"
        >
          {finishing ? "Writing report…" : "End lesson"}
        </button>
      </header>
      {/* On phones the brain map folds away so the chat has room */}
      <details className="group pb-3 lg:hidden">
        <summary className="flex cursor-pointer list-none items-center justify-between rounded-2xl bg-night px-4 py-3 text-sm text-white">
          <span className="font-semibold">Tobi&apos;s brain map</span>
          <span className="flex items-center gap-2 text-mist tabular-nums">
            {state.understood.length} of {plan.concepts.length} understood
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
          Demo mode: Tobi is using a built-in photosynthesis lesson and a simple checker. Add a Gemini API key to teach any topic.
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
                <p className="think flex gap-1 rounded-2xl rounded-bl-md bg-white px-4 py-3 text-xl text-violet shadow-[0_1px_0_var(--color-line)]">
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
            {error && (
              <p role="alert" className="mb-2 text-sm text-flood">
                {error}
              </p>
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
                maxLength={MESSAGE_MAX}
                placeholder="Explain it to Tobi…"
                className="max-h-40 min-h-12 flex-1 resize-none rounded-2xl border-2 border-line bg-white px-4 py-3 leading-snug placeholder:text-dusk focus:border-violet focus:outline-none focus-visible:outline-none"
              />
              <button
                type="submit"
                disabled={!text.trim() || waiting}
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
      <li className="max-w-[85%] self-end whitespace-pre-wrap rounded-2xl rounded-br-md bg-violet px-4 py-3 leading-relaxed text-white">
        <span className="sr-only">You: </span>
        {message.text}
      </li>
    );
  }
  return (
    <li className="flex max-w-[90%] items-end gap-2.5">
      <Tobi className="size-9 shrink-0" />
      <p className="whitespace-pre-wrap rounded-2xl rounded-bl-md bg-white px-4 py-3 leading-relaxed shadow-[0_1px_0_var(--color-line)]">
        <span className="sr-only">Tobi: </span>
        {message.text}
      </p>
    </li>
  );
}
