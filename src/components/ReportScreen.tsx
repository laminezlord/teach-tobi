import { SettingsMenu } from "@/components/SettingsMenu";
import { Tobi } from "@/components/Tobi";
import { language } from "@/lib/languages";
import type { Report } from "@/lib/types";

export function ReportScreen({
  report,
  onAgain,
  onNew,
}: {
  report: Report;
  onAgain: () => void;
  onNew: () => void;
}) {
  const lang = language(report.language);
  return (
    <div dir={lang.dir} lang={lang.code} className="mx-auto w-full max-w-3xl px-5 pb-16">
      <header className="flex items-center justify-between gap-3 py-5">
        <span className="flex items-center gap-2.5">
          <Tobi mood="happy" className="size-9" />
          <span className="text-xl font-bold tracking-tight">Teach Tobi</span>
        </span>
        <SettingsMenu />
      </header>

      <main className="flex flex-col gap-8 pt-4">
        <section>
          <p className="text-muted">
            Understanding report{report.level !== "Other" ? `, ${report.level}` : ""}
          </p>
          <h1 className="mt-1 text-4xl font-bold tracking-tight sm:text-5xl">{report.title}</h1>
        </section>

        <section className="grid gap-4 sm:grid-cols-[auto_1fr] sm:items-center sm:gap-8">
          <p className="flex items-baseline gap-1 text-violet">
            <span className="text-[6.5rem] font-bold leading-none tracking-[-0.05em] tabular-nums">{report.score}</span>
            <span className="text-2xl font-semibold text-muted">/100</span>
          </p>
          <dl className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-white p-4">
              <dt className="text-sm text-muted">Ideas taught</dt>
              <dd className="mt-1 text-2xl font-bold tabular-nums">
                {report.taught} of {report.totalConcepts}
              </dd>
            </div>
            <div className="rounded-2xl bg-white p-4">
              <dt className="text-sm text-muted">Mistakes caught</dt>
              <dd className="mt-1 text-2xl font-bold tabular-nums">
                {report.planted === 0 ? "None made" : `${report.caught} of ${report.planted}`}
              </dd>
            </div>
          </dl>
        </section>

        <p className="text-lg leading-relaxed">{report.summary}</p>

        {report.strengths.length > 0 && (
          <section className="flex flex-col gap-3">
            <h2 className="text-xl font-semibold">What you did well</h2>
            <ul className="flex flex-col gap-2">
              {report.strengths.map((s) => (
                <li key={s} className="flex gap-3 rounded-2xl bg-leaf-soft px-4 py-3 text-leaf-deep">
                  <svg viewBox="0 0 24 24" className="mt-1 size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M5 12l5 5 9-10" />
                  </svg>
                  {s}
                </li>
              ))}
            </ul>
          </section>
        )}

        {report.revise.length > 0 && (
          <section className="flex flex-col gap-3">
            <h2 className="text-xl font-semibold">Revise next</h2>
            <ul className="flex flex-col gap-2">
              {report.revise.map((r) => (
                <li key={r.label + r.detail} className="rounded-2xl border border-line bg-white px-4 py-3">
                  <p className="font-semibold">{r.label}</p>
                  <p className="mt-0.5 leading-relaxed text-muted">{r.detail}</p>
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={onAgain}
            className="min-h-14 flex-1 rounded-2xl bg-violet px-6 text-lg font-semibold text-white shadow-[0_4px_0_var(--color-violet-deep)]"
          >
            Teach it again
          </button>
          <button
            type="button"
            onClick={onNew}
            className="min-h-14 flex-1 rounded-2xl border-2 border-violet px-6 text-lg font-semibold text-violet"
          >
            Teach a new topic
          </button>
        </div>
      </main>
    </div>
  );
}
