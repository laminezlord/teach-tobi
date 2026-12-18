import { demoPlan } from "@/lib/demo";
import { askJSON, hasKey, list, obj, str, strList, int } from "@/lib/gemini";
import { language, languageRule } from "@/lib/languages";
import { rateLimit } from "@/lib/rateLimit";
import { LEVELS, TOPIC_MAX, type Plan, type PlanResponse } from "@/lib/types";

// Turns a topic into a lesson plan: the key ideas to teach, and the mistakes Tobi will make on purpose.

type RawPlan = {
  error?: string;
  title?: string;
  opener?: string;
  concepts?: { label?: string; explanation?: string; keywords?: string[] }[];
  misconceptions?: { whyWrong?: string; verdict?: string; label?: string; claim?: string; correction?: string; keywords?: string[]; conceptIndex?: number }[];
};

const schema = obj(
  {
    error: str,
    title: str,
    opener: str,
    concepts: list(obj({ label: str, explanation: str, keywords: strList })),
    // The model explains why each mistake is wrong and gives an examiner's verdict before writing it,
    // so it can't slip in a statement that is actually true
    misconceptions: list({
      ...obj({
        whyWrong: str,
        verdict: { type: "STRING", enum: ["wrong", "partly right", "right"] },
        label: str,
        claim: str,
        correction: str,
        keywords: strList,
        conceptIndex: int,
      }),
      propertyOrdering: ["whyWrong", "verdict", "label", "claim", "correction", "keywords", "conceptIndex"],
    }),
  },
  ["title", "opener", "concepts", "misconceptions"],
);

export async function POST(request: Request): Promise<Response> {
  const limited = rateLimit(request, "plan");
  if (limited) return limited;
  let body: { topic?: unknown; level?: unknown; language?: unknown };
  try {
    body = await request.json();
  } catch {
    return reply({ ok: false, error: "That didn't come through. Try again." }, 400);
  }
  const topic = typeof body.topic === "string" ? body.topic.replace(/\s+/g, " ").trim().slice(0, TOPIC_MAX) : "";
  const level = LEVELS.includes(body.level as (typeof LEVELS)[number]) ? (body.level as string) : "Other";
  const lang = language(body.language);
  if (topic.length < 2) return reply({ ok: false, error: "Type a topic to teach Tobi." }, 400);

  if (!hasKey()) return reply({ ok: true, plan: demoPlan(level), demo: true });

  // The "2-minute demo" lesson has a hand-checked plan, so it starts at once. The AI still chats and judges.
  if (lang.code === "en" && level === "GCSE" && /^photosynthesis$/i.test(topic))
    return reply({ ok: true, plan: demoPlan(level), demo: false });

  const levelText =
    level === "Other" ? "secondary school (ages 14 to 18)" : `${level} level (${levelHint(level)})`;

  const prompt = `You are planning a short "learn by teaching" lesson. A student will explain a topic to Tobi, a friendly AI classmate who knows nothing about it yet. The plan is secret: only the app sees it.

Topic: ${JSON.stringify(topic)}
Level: ${levelText}
Language: ${languageRule(lang.code)} This includes the title, labels, explanations, claims, corrections, keywords and opener. The topic may be typed in any language.

Check the spelling of every label, because students see them on screen. Return JSON with:
- title: the topic as a short, clear title (max 6 words).
- concepts: exactly 5 key ideas a student must explain to show they really understand this topic at this level. Order them from most basic to most advanced. Each must test a different part of understanding: a definition, a word equation and a symbol equation of the same thing count as ONE idea, not three. Prefer how and why ideas (causes, mechanisms, relationships, consequences) over memorised facts. Each has:
  - label: 2 to 5 words, as it would appear on a mind map. Name the idea, don't state it (e.g. "Role of chlorophyll", not "Chlorophyll absorbs light").
  - explanation: one sentence stating the correct idea, at this level. It must be factually correct and match what this exam expects; prefer the standard textbook statement over a clever one. No idea may simply repeat another.
  - keywords: 3 to 6 lowercase words or short phrases a correct explanation would probably use.
- misconceptions: exactly 3 candidate mistakes (the app keeps the best 2) that real students at this level genuinely and commonly make about this topic, the kind a teacher or examiner would recognise. Each must directly contradict one of the key ideas, so that an examiner would mark it wrong if a student wrote it in the exam. It must not be a true fact stretched with "only", "always", "never" or "just", and not a simplification that is roughly right at this level (for example, "Rain falls when cloud droplets get too heavy" is basically correct, so it is NOT a misconception). Each must sound reasonable to someone half-understanding the topic. No trick questions, no absurd claims, no mistakes about obscure details, and each about a different key idea. Each has, in this order:
  - whyWrong: one sentence explaining exactly which key idea it contradicts and why it is false at this level. Write this first and use it to check the mistake.
  - verdict: how an examiner would mark the label if a student wrote it as an answer: "wrong", "partly right" or "right". Be strict and honest; only "wrong" mistakes are used.
  - label: the wrong idea as a short statement, 2 to 6 words, for a mind map. It must state the same wrong belief as the claim, not describe the error. Good: "Food comes from soil". Bad: "Misunderstanding plant nutrition". Read on its own, with no context, the label must be a false statement: "Photosynthesis only happens in daylight" is true, so it is a bad label; "Plants only respire at night" is false, so it is a good one.
  - claim: Tobi saying the mistake as his own idea, in casual first person, as a question checking he's right. One or two sentences. It must state the wrong idea plainly, without hedging words that make it accidentally true. Example: "Wait, so plants get their food from the soil, right?"
  - correction: one sentence saying what is actually true.
  - keywords: 3 to 6 lowercase words a student correcting it would probably use.
  - conceptIndex: which concept (0 to 4) it relates to.
- opener: Tobi's first message. Friendly and curious, admits he doesn't know the topic, and asks the student to start explaining. Max 2 short sentences. Don't explain anything or hint at any key idea yourself.

If the topic is not something a student would study at school or for an exam, or it is harmful or inappropriate, return only {"error": "<one short friendly sentence saying Tobi can only learn school topics>"} with the other fields empty.`;

  const result = await askJSON<RawPlan>(prompt, schema, 0.4);
  if (!result.ok) return reply({ ok: false, error: result.error }, result.busy ? 429 : 502);

  const raw = result.data;
  if (raw.error) return reply({ ok: false, error: raw.error }, 422);

  const concepts = (raw.concepts ?? [])
    .filter((c) => c.label && c.explanation)
    .slice(0, 6)
    .map((c, i) => ({
      id: `c${i}`,
      label: c.label!.trim(),
      explanation: c.explanation!.trim(),
      keywords: (c.keywords ?? []).map((k) => k.toLowerCase()).slice(0, 6),
    }));
  const misconceptions = (raw.misconceptions ?? [])
    .filter((m) => m.verdict === "wrong" && m.label && m.claim && m.correction)
    .slice(0, 2)
    .map((m, i) => ({
      id: `m${i}`,
      label: m.label!.trim(),
      claim: m.claim!.trim(),
      correction: m.correction!.trim(),
      keywords: (m.keywords ?? []).map((k) => k.toLowerCase()).slice(0, 6),
      concept:
        Number.isInteger(m.conceptIndex) && m.conceptIndex! >= 0 && m.conceptIndex! < concepts.length
          ? `c${m.conceptIndex}`
          : undefined,
    }));

  if (concepts.length < 3 || !raw.opener)
    return reply({ ok: false, error: "Tobi couldn't get ready for that topic. Try wording it differently." }, 502);

  const plan: Plan = {
    topic,
    level,
    language: lang.code,
    title: (raw.title || topic).trim(),
    concepts,
    misconceptions,
    opener: raw.opener.trim(),
  };
  return reply({ ok: true, plan, demo: false });
}

function levelHint(level: string): string {
  switch (level) {
    case "SAT":
      return "US college admissions test";
    case "AP":
      return "US Advanced Placement, first-year university level";
    case "IB":
      return "International Baccalaureate Diploma";
    case "GCSE":
      return "UK exams at age 16";
    case "A-Level":
      return "UK exams at age 18";
    case "WAEC":
      return "West African Senior School Certificate";
    default:
      return "secondary school";
  }
}

function reply(body: PlanResponse, status = 200): Response {
  return Response.json(body, { status });
}
