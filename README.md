# Teach Tobi 🟣

**Don't study it. Teach it.** Tobi is an AI classmate who doesn't get it yet. Explain any topic to him, catch the mistakes he makes on purpose, and find out what you really understand before the exam does.

## The problem

Rereading notes and highlighting feel like studying, but they mostly build familiarity, not understanding. Students find out what they don't know in the exam. Most AI study tools make it worse: the AI explains, the student nods along.

Teaching is one of the best ways to learn (the "protégé effect"). When you explain something to someone who doesn't get it, the gaps show up fast. Teach Tobi gives every student someone to teach.

## How it works

1. **Pick a topic** and your exam (SAT, AP, IB, GCSE, A-Level, WAEC, or none). Gemini plans a short lesson: 5 key ideas, plus 2 classic mistakes students make about this topic. The plan is secret.
2. **Teach Tobi** in your own words. After every message, Gemini judges which key ideas you've now explained clearly, and Tobi replies like a curious classmate. He never explains the topic himself.
3. **Watch his brain map.** Each idea lights up once you've taught it properly. Just naming a term doesn't count.
4. **Catch his mistakes.** After your 2nd and 5th explanations, Tobi confidently says one of the planted wrong ideas. It shows up in yellow on his brain map. Correct him and it gets struck through.
5. **Get your report.** A score out of 100 (one point for every idea taught and every mistake caught), what you did well, and exactly what to revise next, including any mistake you let slip.

## How it's built

| Part | Tool |
| --- | --- |
| App | Next.js, React, Tailwind CSS |
| AI | Gemini, with JSON schemas for the lesson plan, each turn and the report |
| Hosting | Vercel |

- The Gemini API key stays on the server.
- The app decides when Tobi plants a mistake and works out the score, so these are fair and consistent. The AI judges explanations and writes Tobi's replies.
- Requests are trimmed and checked on the server, so a tampered request can't stuff the prompt.
- Lessons and past reports are saved in the browser. No account needed.

| File | What it does |
| --- | --- |
| `src/app/api/plan/route.ts` | Turns a topic into a secret lesson plan |
| `src/app/api/turn/route.ts` | Judges the student's explanation and writes Tobi's reply |
| `src/app/api/report/route.ts` | Builds the understanding report |
| `src/lib/lesson.ts` | Shared rules: when to plant mistakes, scoring |
| `src/components/BrainMap.tsx` | Tobi's brain map |

## Run it locally

```bash
npm install
cp .env.example .env.local   # add your Gemini API key
npm run dev
```

Without a key, the app runs in **demo mode**: a built-in photosynthesis lesson with a simple keyword checker, so you can try the whole flow.

## Deploy

Import the repo into Vercel and add `GEMINI_API_KEY` (free at aistudio.google.com/apikey). That's it.

## How AI was used

- **In the app:** Gemini plans each lesson, judges what the student explained, plays Tobi, and writes the report feedback.
- **While building:** AI coding assistants helped write and review the code.

## Built for Ryze Hacks 2026

All the code in this repo was written during Ryze Hacks, from December 10, 2026. Before the hackathon I made a design prototype of the idea (a landing page with a scripted demo lesson at teach-tobi.vercel.app). This app is the real, working version built during the event.
