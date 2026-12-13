// A key idea the student needs to teach Tobi
export type Concept = {
  id: string; // c0, c1, ...
  label: string; // short, as it appears on the brain map
  explanation: string; // the correct idea, in one sentence
  keywords: string[];
};

// A common mistake Tobi will say as if he believes it
export type Misconception = {
  id: string; // m0, m1
  label: string; // the wrong idea in a few words, for the brain map
  claim: string; // Tobi's wrong belief, in his own words
  correction: string; // what's actually true
  keywords: string[];
  concept?: string; // the key idea this mistake is about, for the brain map
};

export type Plan = {
  topic: string;
  level: string;
  language?: string; // code from LANGUAGES; missing means English (lessons saved before languages existed)
  title: string;
  concepts: Concept[];
  misconceptions: Misconception[];
  opener: string;
};

export type Message = {
  role: "tobi" | "student" | "note";
  text: string;
};

export type LessonState = {
  understood: string[]; // concept ids
  planted: { id: string; turn: number }[]; // misconceptions Tobi has said, and on which student turn
  caught: string[]; // misconception ids the student corrected
};

export type Lesson = {
  id: string;
  plan: Plan;
  messages: Message[];
  state: LessonState;
  demo: boolean;
  startedAt: string;
};

export type Report = {
  lessonId: string;
  title: string;
  level: string;
  score: number;
  taught: number;
  totalConcepts: number;
  caught: number;
  planted: number;
  summary: string;
  strengths: string[];
  revise: { label: string; detail: string }[];
  finishedAt: string;
  language?: string;
};

export const LEVELS = ["SAT", "AP", "IB", "GCSE", "A-Level", "WAEC", "Other"] as const;

export const TOPIC_MAX = 80;
export const MESSAGE_MAX = 1200;

// API shapes
export type PlanResponse = { ok: true; plan: Plan; demo: boolean } | { ok: false; error: string };

export type TurnRequest = {
  plan: Plan;
  messages: Message[];
  state: LessonState;
  demo?: boolean; // a built-in lesson, which never needs the AI
};

export type TurnResponse =
  | {
      ok: true;
      reply: string;
      newlyUnderstood: string[];
      caught: string[];
      planted: string | null;
      demo: boolean;
    }
  | { ok: false; error: string };

export type ReportResponse = { ok: true; report: Report } | { ok: false; error: string };
