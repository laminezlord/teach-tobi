"use client";

import { useEffect, useId, useRef, useState } from "react";
import { loadSettings, saveSettings, type Settings } from "@/lib/settings";

const OPTIONS: { key: keyof Settings; label: string; hint: string }[] = [
  { key: "largeText", label: "Larger text", hint: "Makes all the words bigger." },
  { key: "dyslexia", label: "Dyslexia-friendly", hint: "More space between letters, words and lines." },
  { key: "contrast", label: "High contrast", hint: "Darker text and stronger borders." },
];

// A small menu of reading settings, opened from a gear button in each screen's header
export function SettingsMenu() {
  const [open, setOpen] = useState(false);
  const [settings, setSettings] = useState<Settings>(loadSettings);
  const panelId = useId();
  const wrap = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    const onClick = (e: MouseEvent) => {
      if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [open]);

  function toggle(key: keyof Settings) {
    const next = { ...settings, [key]: !settings[key] };
    setSettings(next);
    saveSettings(next);
  }

  return (
    <div ref={wrap} className="relative">
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label="Reading settings"
        title="Reading settings"
        onClick={() => setOpen((o) => !o)}
        className="grid size-10 place-items-center rounded-full border-2 border-line bg-white text-ink aria-expanded:border-violet aria-expanded:text-violet"
      >
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
          <path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
          <circle cx="16" cy="7" r="2.2" />
          <circle cx="10" cy="17" r="2.2" />
        </svg>
      </button>
      {open && (
        <div
          id={panelId}
          role="group"
          aria-label="Reading settings"
          className="absolute end-0 top-12 z-30 w-[min(20rem,calc(100vw-2rem))] rounded-2xl border border-line bg-white p-2 text-ink shadow-[0_16px_40px_-12px_rgb(27_31_59/0.35)]"
        >
          <p className="px-3 pb-1 pt-2 text-sm font-semibold text-muted">Reading settings</p>
          {OPTIONS.map((o) => (
            <button
              key={o.key}
              type="button"
              role="switch"
              aria-checked={settings[o.key]}
              onClick={() => toggle(o.key)}
              className="flex w-full items-center justify-between gap-4 rounded-xl px-3 py-2.5 text-start hover:bg-paper"
            >
              <span>
                <span className="block font-semibold">{o.label}</span>
                <span className="block text-sm text-muted">{o.hint}</span>
              </span>
              <span
                aria-hidden="true"
                className={`relative h-7 w-12 shrink-0 rounded-full transition-colors motion-reduce:transition-none ${settings[o.key] ? "bg-violet" : "bg-mist"}`}
              >
                <span
                  className={`absolute top-1 size-5 rounded-full bg-white shadow transition-[inset-inline-start] motion-reduce:transition-none ${settings[o.key] ? "start-6" : "start-1"}`}
                />
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
