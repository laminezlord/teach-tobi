import type { Concept, Misconception, Plan, TurnRequest } from "@/lib/types";
import { activeMisconceptions } from "@/lib/lesson";

// Demo mode: used when no Gemini API key is set, or when the AI drops out during the demo lesson.
// One built-in topic, and a simple keyword checker instead of the AI judge.

export function demoPlan(level: string): Plan {
  return {
    topic: "Photosynthesis",
    level,
    language: "en",
    title: "Photosynthesis",
    opener: "Okay, I'm ready! I keep hearing about photosynthesis but I honestly have no idea what it is. What even is it?",
    concepts: [
      {
        id: "c0",
        label: "Sunlight as energy",
        explanation: "Plants use energy from sunlight to make their own food.",
        keywords: ["sun", "light", "energy"],
      },
      {
        id: "c1",
        label: "Chlorophyll",
        explanation: "Chlorophyll in the chloroplasts absorbs the light energy.",
        keywords: ["chlorophyll", "chloroplast", "green", "absorb"],
      },
      {
        id: "c2",
        label: "Water from roots",
        explanation: "Water is absorbed by the roots and carried up to the leaves.",
        keywords: ["water", "root", "xylem"],
      },
      {
        id: "c3",
        label: "Carbon dioxide from air",
        explanation: "Carbon dioxide enters the leaves from the air through tiny pores called stomata.",
        keywords: ["carbon dioxide", "co2", "stomata", "air"],
      },
      {
        id: "c4",
        label: "Glucose and oxygen",
        explanation: "The products are glucose, which the plant uses for energy, and oxygen, which is released.",
        keywords: ["glucose", "sugar", "oxygen", "o2"],
      },
    ],
    misconceptions: [
      {
        id: "m0",
        label: "Food comes from soil",
        claim: "Wait, so plants basically get their food from the soil, right? Like the soil is their dinner?",
        correction: "Soil gives water and minerals, but the food (glucose) is made in the leaves by photosynthesis.",
        keywords: ["soil", "leaves", "glucose", "make", "minerals"],
        concept: "c0",
      },
      {
        id: "m1",
        label: "Plants never use oxygen",
        claim: "So I guess plants only breathe in carbon dioxide and never use oxygen at all?",
        correction: "Plants also respire all the time, using oxygen, even though photosynthesis releases more oxygen in daylight.",
        keywords: ["respire", "respiration", "oxygen", "also", "night"],
        concept: "c4",
      },
    ],
  };
}

export function isDemoPlan(plan: Plan): boolean {
  return plan.opener === demoPlan(plan.level).opener;
}

const NEGATIONS = ["no", "not", "wrong", "actually", "isn't", "doesn't", "don't", "nope", "incorrect"];

function words(text: string): string {
  return ` ${text.toLowerCase().replace(/[^a-z0-9 ]/g, " ")} `;
}

function hits(text: string, keywords: string[]): number {
  const w = words(text);
  return keywords.filter((k) => w.includes(k.toLowerCase())).length;
}

export function demoTurn(
  req: TurnRequest,
  plant: Misconception | null,
): { reply: string; newlyUnderstood: string[]; caught: string[] } {
  const { plan, state, messages } = req;
  const last = [...messages].reverse().find((m) => m.role === "student")?.text ?? "";

  // A bare name-drop ("it's about sunlight") isn't an explanation, so ask for a real sentence
  const explained = last.trim().split(/\s+/).length >= 7;
  const newlyUnderstood = plan.concepts
    .filter(() => explained)
    .filter((c) => !state.understood.includes(c.id))
    .filter((c) => hits(last, c.keywords) >= Math.min(2, c.keywords.length))
    .map((c) => c.id);

  const negates = hits(last, NEGATIONS) > 0;
  const caught = activeMisconceptions(plan, state)
    .filter((m) => negates && hits(last, m.keywords) >= 1)
    .map((m) => m.id);

  const parts: string[] = [];
  if (caught.length) {
    const m = plan.misconceptions.find((x) => x.id === caught[0])!;
    parts.push(`Ohh, I had that totally wrong. So ${lowerFirst(m.correction)}`);
  } else if (newlyUnderstood.length) {
    const c = plan.concepts.find((x) => x.id === newlyUnderstood[0])!;
    parts.push(`Okay, I think I get it: ${lowerFirst(c.explanation)}`);
  } else {
    parts.push("Hmm, I'm not sure I followed that.");
  }

  const understood = new Set([...state.understood, ...newlyUnderstood]);
  if (plant) {
    parts.push(plant.claim);
  } else {
    const next = plan.concepts.find((c) => !understood.has(c.id));
    if (next) parts.push(`But what about ${lowerFirst(next.label)}? How does that fit in?`);
    else parts.push("I think I actually get photosynthesis now. Thanks for teaching me!");
  }

  return { reply: parts.join(" "), newlyUnderstood, caught };
}

function lowerFirst(s: string): string {
  return s.charAt(0).toLowerCase() + s.slice(1);
}

// "I'm stuck" in demo mode: a smaller question about the next idea, without the answer
const DEMO_HINTS: Record<string, string> = {
  c0: "No worries! Let's start small: where do you think a plant gets the energy to grow?",
  c1: "That's okay! Leaves are green for a reason. What do you think the green stuff is doing?",
  c2: "No problem. If you forgot to water a plant for a week, what would happen, and why?",
  c3: "All good! Plants need something from the air too. What gas do you think they take in?",
  c4: "That's fine! After all that work, what does the plant actually make, and what does it give off?",
};

export function demoStuck(concept: Concept): string {
  return DEMO_HINTS[concept.id] ?? `No worries! Let's go smaller: what's one thing you remember about ${lowerFirst(concept.label)}?`;
}
