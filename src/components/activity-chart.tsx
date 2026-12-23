"use client";
import { useState } from "react";
import { cn } from "@/lib/utils";

export type ActivityDay = { key: string; label: string; weekday: string; lessons: number; quizzes: number };

/** Validated categorical slots 1–2 (blue, orange) on the card surface #fffdf7: all six checks pass. */
const SERIES = [
  { id: "lessons", label: "Lessons completed", color: "#257de0" },
  { id: "quizzes", label: "Quiz submissions", color: "#eb6311" },
] as const;

const H = 140; // plot height in px

/** 14-day grouped bar chart: per-day hover tooltip, legend, table view. */
export function ActivityChart({ days }: { days: ActivityDay[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const [table, setTable] = useState(false);
  const max = Math.max(1, ...days.flatMap((d) => [d.lessons, d.quizzes]));
  const nice = niceMax(max);
  const ticks = [0, nice / 2, nice];
  const total = days.reduce((s, d) => ({ lessons: s.lessons + d.lessons, quizzes: s.quizzes + d.quizzes }), { lessons: 0, quizzes: 0 });

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
        {SERIES.map((s) => (
          <span key={s.id} className="flex items-center gap-2 text-ink-soft">
            <span className="size-2.5 rounded-sm" style={{ background: s.color }} />
            {s.label} <b className="font-mono text-ink tabular-nums">{total[s.id]}</b>
          </span>
        ))}
        <button type="button" onClick={() => setTable((t) => !t)} className="ml-auto font-medium text-muted underline-offset-2 hover:text-ink hover:underline">
          {table ? "Show chart" : "Show as table"}
        </button>
      </div>

      {table ? (
        <div className="max-h-64 overflow-y-auto rounded-xl border border-line">
          <table className="table text-xs">
            <thead><tr><th className="px-3 py-2">Day</th><th className="px-3 py-2 text-right">Lessons</th><th className="px-3 py-2 text-right">Quizzes</th></tr></thead>
            <tbody>
              {[...days].reverse().map((d) => (
                <tr key={d.key} className="border-t border-line">
                  <td className="px-3 py-1.5">{d.weekday} {d.label}</td>
                  <td className="px-3 py-1.5 text-right font-mono tabular-nums">{d.lessons}</td>
                  <td className="px-3 py-1.5 text-right font-mono tabular-nums">{d.quizzes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="relative flex gap-2" role="img" aria-label={`Activity over the last ${days.length} days: ${total.lessons} lessons completed, ${total.quizzes} quiz submissions.`}>
          {/* y axis */}
          <div className="relative w-6 shrink-0 font-mono text-[10px] text-muted" style={{ height: H }}>
            {ticks.map((t) => (
              <span key={t} className="absolute right-0 -translate-y-1/2 tabular-nums" style={{ top: H - (t / nice) * H }}>{t}</span>
            ))}
          </div>
          <div className="min-w-0 flex-1">
            <div className="relative" style={{ height: H }}>
              {ticks.map((t) => (
                <div key={t} className={cn("absolute inset-x-0 border-t", t === 0 ? "border-black/25" : "border-dashed border-black/10")} style={{ top: H - (t / nice) * H }} />
              ))}
              <div className="absolute inset-0 flex">
                {days.map((d, i) => (
                  <div key={d.key} className="relative flex h-full flex-1 items-end justify-center gap-[2px]"
                    onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}
                    onFocus={() => setHover(i)} onBlur={() => setHover(null)} tabIndex={0}
                    aria-label={`${d.weekday} ${d.label}: ${d.lessons} lessons, ${d.quizzes} quizzes`}>
                    {hover === i && <div className="absolute inset-y-0 inset-x-[2px] rounded-md bg-black/[0.04]" />}
                    {SERIES.map((s) => {
                      const v = d[s.id];
                      return (
                        <div key={s.id} className="relative w-[38%] max-w-3 origin-bottom animate-[bar-grow_600ms_ease-out_both] rounded-t-[4px]"
                          style={{ height: v ? Math.max(3, (v / nice) * H) : 0, background: s.color, animationDelay: `${i * 25}ms` }} />
                      );
                    })}
                    {hover === i && (
                      <div className={cn("pointer-events-none absolute bottom-full z-10 mb-2 w-max rounded-xl border border-black/10 bg-card px-3 py-2 text-xs shadow-[var(--shadow-lift)]",
                        i > days.length - 4 ? "right-0" : i < 3 ? "left-0" : "left-1/2 -translate-x-1/2")}>
                        <p className="font-semibold">{d.weekday}, {d.label}</p>
                        {SERIES.map((s) => (
                          <p key={s.id} className="mt-1 flex items-center gap-2 text-ink-soft">
                            <span className="size-2 rounded-sm" style={{ background: s.color }} />{s.label}
                            <b className="ml-auto pl-3 font-mono text-ink tabular-nums">{d[s.id]}</b>
                          </p>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
            <div className="mt-2 flex font-mono text-[10px] text-muted">
              {days.map((d, i) => (
                <span key={d.key} className="flex-1 text-center">{i % 2 === days.length % 2 ? "" : d.label.split(" ")[0]}</span>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function niceMax(n: number) {
  if (n <= 4) return 4;
  const pow = 10 ** Math.floor(Math.log10(n));
  const step = [1, 2, 2.5, 5, 10].find((s) => s * pow >= n / 1) ?? 10;
  const v = step * pow;
  return v % 2 === 0 ? v : v * 2;
}
