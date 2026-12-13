"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { LessonScreen } from "@/components/LessonScreen";
import { ReportScreen } from "@/components/ReportScreen";
import { StartScreen } from "@/components/StartScreen";
import { Tobi } from "@/components/Tobi";
import { postJSON } from "@/lib/api";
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

  // Each new screen opens at the top, so the report starts with the score. The lesson scrolls itself to the latest message.
  useEffect(() => {
    if (stage.name === "lesson") return;
    const toTop = () => window.scrollTo({ top: 0, behavior: "instant" });
    toTop();
    // The chat's smooth scroll may still be running, so do it once more after it has been cancelled
    const again = setTimeout(toTop, 60);
    return () => clearTimeout(again);
  }, [stage.name]);

  async function start(topic: string, level: string, language: string) {
    setStage({ name: "preparing", topic });
    {
      const data = await postJSON<PlanResponse>("/api/plan", { topic, level, language });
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
    }
  }

  async function finish(lesson: Lesson): Promise<string | null> {
    {
      const data = await postJSON<ReportResponse>("/api/report", lesson);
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
