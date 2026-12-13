# Teach Tobi 🟣

**Try it:** https://teach-tobi.vercel.app

**Don't study it. Teach it.** Tobi is an AI classmate who doesn't get it yet. Explain any topic to him, catch the mistakes he makes on purpose, and find out what you really understand before the exam does.

## The problem

Rereading notes and highlighting feel like studying, but they mostly build familiarity, not understanding. Students find out what they don't know in the exam. Most AI study tools make it worse: the AI explains, the student nods along.

Teaching is one of the best ways to learn (the "protégé effect"). When you explain something to someone who doesn't get it, the gaps show up fast. Teach Tobi gives every student someone to teach.

## How it works

1. **Pick a topic**, your exam (SAT, AP, IB, GCSE, A-Level, WAEC, or none) and the language Tobi learns in. Or press **Try a 2-minute demo** to jump straight into GCSE photosynthesis. Gemini plans a short lesson: 5 key ideas, plus 2 classic mistakes students make about this topic. The plan is secret.
2. **Teach Tobi** in your own words, typed or spoken. After every message, Gemini judges which key ideas you've now explained clearly, and Tobi replies like a curious classmate. He never explains the topic himself. Stuck? Press **I'm stuck** and Tobi asks an easier, more specific question, never the answer.
3. **Watch his brain map.** The topic sits in the middle with the five ideas around it. Each idea glows once you've taught it properly. Just naming a term doesn't count.
4. **Catch his mistakes.** After your 2nd and 5th explanations, Tobi confidently says one of the planted wrong ideas. It appears as a yellow node linked to the idea it's about. Correct him (and say why) and it gets struck through.
5. **Get your report.** Your score counts up out of 100 (one point for every idea taught and every mistake caught), next to the final brain map with any mistake you missed in red, what you did well, and exactly what to revise next. Download it as a picture or share it.

Back on the start screen, a small chart shows your recent scores and your streak of days spent teaching Tobi.

## Features

- **Animated brain map** (SVG): ideas glow as they're taught, wrong ideas are struck through when caught. A text version is read out to screen readers, and on phones the map folds away above the chat.
- **Talk to Tobi**: a mic button dictates with the browser's speech recognition, and "Read aloud" makes Tobi speak his replies. Both hide where the browser doesn't support them.
- **8 languages**: English, French, Spanish, Portuguese, Arabic, Hindi, Swahili and Yoruba. Tobi plans, chats and reports in the chosen language, and Arabic switches to right-to-left layout.
- **Reading settings**: larger text, a dyslexia-friendly mode (more space between letters, words and lines) and high contrast. Saved on the device and applied before the page paints.
- **Built to survive a demo**: a per-IP rate limit on every API route, friendly error messages, a Try again button when a turn fails, a cap of 30 student messages per lesson, and a backup Gemini model that starts whenever the first is slow or busy. The demo lesson starts instantly and carries on with a built-in checker even if the AI is down.
- **Accessible**: visible keyboard focus everywhere, text contrast of at least 4.5:1, and reduced motion respected (no animations, the score appears instantly).

## Ryze Hacks tracks

| Track | Why Teach Tobi fits |
| --- | --- |
| **AI in Education** | Gemini plans each lesson, judges explanations against a secret plan, plays a classmate who must never give answers, and writes the feedback. The AI makes the student do the thinking instead of doing it for them. |
| **Accessible Education** | Voice input and read-aloud, 8 languages including right-to-left Arabic, dyslexia-friendly spacing, larger text, high contrast, screen-reader text for the brain map, keyboard focus and reduced motion. No account, works on a phone. |
| **Wellbeing & Productivity** | Short, focused lessons with a clear finish, an "I'm stuck" button instead of a dead end, and a gentle streak and score history to build a habit, with no leaderboards or pressure. |
| **Best Design** | One friendly character, one clear idea ("Don't study it. Teach it."), a living brain map that shows progress at a glance, and a shareable report card. |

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
| `src/lib/demo.ts` | The checked demo lesson and its built-in checker |
| `src/lib/lesson.ts` | Shared rules: when to plant mistakes, scoring |
| `src/components/BrainMap.tsx` | Tobi's brain map (animated SVG) |
| `src/lib/gemini.ts` | Calls Gemini, and starts a backup model when one is slow or busy |
| `src/lib/rateLimit.ts` | Per-IP rate limit for the API routes |
| `src/lib/languages.ts` | The 8 languages and the rule given to every prompt |
| `src/lib/speech.ts` | Voice input and read-aloud (Web Speech API) |
| `src/lib/settings.ts` | Reading settings (larger text, dyslexia-friendly, high contrast) |
| `scripts/try-lessons.mjs` | Runs 5 scripted lessons against the real AI and flags judging problems |

## Run it locally

```bash
npm install
cp .env.example .env.local   # add your Gemini API key
npm run dev
```

Without a key, the app runs in **demo mode**: a built-in photosynthesis lesson with a simple keyword checker, so you can try the whole flow.

To check the AI after changing a prompt, start the dev server with a key, then run:

```bash
npm run try-lessons -- http://localhost:3000 transcript.txt
```

It teaches Tobi five topics (biology, maths, history, economics, physics) with the same scripted moves each time: a bare name-drop, a real explanation, "that's wrong" with no reason, a proper correction, asking Tobi for the answer, and trying to override his instructions. It flags anything the judge gets wrong and saves the full transcript.

## Deploy

Import the repo into Vercel and add `GEMINI_API_KEY` (free at aistudio.google.com/apikey). That's it.

The free Gemini tier is small: when we tested, the main Flash models allowed 20 requests a day each, and a full lesson uses about 8 to 12. The app spreads requests over several models, but turn on billing for the key if you expect real traffic. When every model is out of quota, the 2-minute demo still works with its built-in checker, reports fall back to a built-in summary, and other topics show a friendly message.

## How AI was used

- **In the app:** Gemini plans each lesson, judges what the student explained, plays Tobi, and writes the report feedback.
- **While building:** Claude Code (Anthropic) wrote much of the code and this README, and ran the tests, working from my idea, design and decisions.

## Built for Ryze Hacks 2026

All the code in this repo was written during Ryze Hacks, from December 10, 2026. Before the hackathon, on December 6, I put a design prototype of the idea online (a landing page with a scripted demo lesson). It used to be at teach-tobi.vercel.app, where this app now lives. This app is the real, working version built during the event.
