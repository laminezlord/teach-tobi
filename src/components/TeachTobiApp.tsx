"use client";

import { useState, useSyncExternalStore } from "react";
import { LessonScreen } from "@/components/LessonScreen";
import { ReportScreen } from "@/components/ReportScreen";
import { StartScreen } from "@/components/StartScreen";
import { Tobi } from "@/components/Tobi";
import { newId } from "@/lib/lesson";
import { addReport, loadCurrent, loadHistory, saveCurrent } from "@/lib/storage";
import type { Lesson, PlanResponse, Report, ReportResponse } from "@/lib/types";

type Stage =
  | { name: "start"; error?: string }
  | { name: "preparing"; topic: string }
  | { name: "lesson"; lesson: Lesson }
  | { name: "report"; report: Report; topic: string; level: string; language: string; lesson?: Lesson };

// Lessons are saved in the browser, so wait until we're in the browser before showing anything
export function TeachTobiApp() {
  const inBrowser = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  if (!inBrowser) return <div className="min-h-dvh" />;
  return <App />;
}

function App() {
  const [stage, setStage] = useState<Stage>({ name: "start" });
  const [saved, setSaved] = useState<Lesson | null>(() => loadCurrent());
  const [history, setHistory] = useState<Report[]>(() => loadHistory());

  async function start(topic: string, level: string, language: string) {
    setStage({ name: "preparing", topic });
    try {
      const res = await fetch("/api/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic, level, language }),
      });
      const data = (await res.json()) as PlanResponse;
      if (!data.ok) {
        setStage({ name: "start", error: data.error });
        return;
      }
      const lesson: Lesson = {
        id: newId(),
        plan: data.plan,
        messages: [{ role: "tobi", text: data.plan.opener }],
        state: { understood: [], planted: [], caught: [] },
        demo: data.demo,
        startedAt: new Date().toISOString(),
      };
      saveCurrent(lesson);
      setSaved(lesson);
      setStage({ name: "lesson", lesson });
    } catch {
      setStage({ name: "start", error: "Couldn't reach Tobi. Check your connection and try again." });
    }
  }

  async function finish(lesson: Lesson): Promise<string | null> {
    try {
      const res = await fetch("/api/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(lesson),
      });
      const data = (await res.json()) as ReportResponse;
      if (!data.ok) return data.error;
      addReport(data.report);
      saveCurrent(null);
      setSaved(null);
      setHistory(loadHistory());
      setStage({
        name: "report",
        report: data.report,
        topic: lesson.plan.topic,
        level: lesson.plan.level,
        language: lesson.plan.language ?? "en",
        lesson,
      });
      return null;
    } catch {
      return "Couldn't reach Tobi. Check your connection and try again.";
    }
  }

  function update(lesson: Lesson) {
    saveCurrent(lesson);
    setSaved(lesson);
  }

  switch (stage.name) {
    case "start":
      return (
        <StartScreen
          error={stage.error}
          inProgress={saved}
          history={history}
          onStart={start}
          onResume={() => saved && setStage({ name: "lesson", lesson: saved })}
        />
      );
    case "preparing":
      return (
        <main className="grid min-h-dvh place-items-center px-6" aria-busy="true">
          <div className="flex flex-col items-center gap-5 text-center">
            <Tobi mood="thinking" className="size-24" />
            <p className="text-2xl font-semibold" role="status">
              Tobi is getting ready to learn
              <br />
              <span className="text-violet">{stage.topic}</span>
            </p>
            <p className="think flex gap-1.5 text-3xl text-violet" aria-hidden="true">
              <span>•</span>
              <span>•</span>
              <span>•</span>
            </p>
          </div>
        </main>
      );
    case "lesson":
      return (
        <LessonScreen
          key={stage.lesson.id}
          initial={stage.lesson}
          onChange={update}
          onFinish={finish}
          onLeave={() => setStage({ name: "start" })}
        />
      );
    case "report":
      return (
        <ReportScreen
          report={stage.report}
          map={stage.lesson && { plan: stage.lesson.plan, state: stage.lesson.state }}
          onAgain={() => start(stage.topic, stage.level, stage.language)}
          onNew={() => setStage({ name: "start" })}
        />
      );
  }
}
