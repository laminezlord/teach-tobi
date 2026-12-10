// Saves the lesson in progress and past reports on this device.
// Browser storage can be missing or blocked, so every call is guarded.

import type { Lesson, Report } from "@/lib/types";

const CURRENT = "tobi:current";
const HISTORY = "tobi:history";

function read<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage blocked or full: the lesson still works, it just won't survive a reload
  }
}

export function loadCurrent(): Lesson | null {
  const lesson = read<Lesson>(CURRENT);
  return lesson?.plan?.concepts && Array.isArray(lesson.messages) ? lesson : null;
}

export function saveCurrent(lesson: Lesson | null) {
  write(CURRENT, lesson);
}

export function loadHistory(): Report[] {
  const list = read<Report[]>(HISTORY);
  return Array.isArray(list) ? list : [];
}

export function addReport(report: Report) {
  write(HISTORY, [report, ...loadHistory().filter((r) => r.lessonId !== report.lessonId)].slice(0, 20));
}

// The language the student last picked
export function loadLanguage(): string {
  return read<string>("tobi:language") ?? "en";
}

export function saveLanguage(code: string) {
  write("tobi:language", code);
}

// Small on/off preferences, like "Tobi reads aloud"
export function loadFlag(name: string): boolean {
  return read<boolean>(`tobi:${name}`) === true;
}

export function saveFlag(name: string, on: boolean) {
  write(`tobi:${name}`, on);
}
