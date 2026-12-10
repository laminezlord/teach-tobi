import type { Lesson, LessonState, Message, Misconception, Plan } from "@/lib/types";

// Rules shared by the browser and the server, so both agree on what happens when.

// Tobi slips in his first wrong idea after the student's 2nd explanation, the second after the 5th
const PLANT_AT_TURN = [2, 5];

// A lesson ends after this many student messages, so one lesson can't run up the AI bill forever
export const MAX_TURNS = 30;

export function studentTurns(messages: Message[]): number {
  return messages.filter((m) => m.role === "student").length;
}

// Which misconception (if any) Tobi should say in his next reply
export function misconceptionToPlant(plan: Plan, state: LessonState, turn: number): Misconception | null {
  for (let i = 0; i < plan.misconceptions.length; i++) {
    const m = plan.misconceptions[i];
    const due = PLANT_AT_TURN[i] ?? PLANT_AT_TURN[PLANT_AT_TURN.length - 1] + 3 * i;
    if (turn >= due && !state.planted.some((p) => p.id === m.id)) return m;
  }
  return null;
}

// Misconceptions Tobi still believes
export function activeMisconceptions(plan: Plan, state: LessonState): Misconception[] {
  return plan.misconceptions.filter(
    (m) => state.planted.some((p) => p.id === m.id) && !state.caught.includes(m.id),
  );
}

export function isComplete(lesson: Lesson): boolean {
  const { plan, state } = lesson;
  return (
    state.understood.length >= plan.concepts.length &&
    state.planted.length >= plan.misconceptions.length &&
    activeMisconceptions(plan, state).length === 0
  );
}

// One point for every idea taught and every planted mistake caught, out of 100
export function score(plan: Plan, state: LessonState): number {
  const possible = plan.concepts.length + state.planted.length;
  if (possible === 0) return 0;
  const earned = state.understood.length + state.caught.length;
  return Math.round((100 * earned) / possible);
}

export function newId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`;
}
