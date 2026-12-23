import Link from "next/link";
import { ArrowRight, CheckCircle2, ClipboardList, RotateCcw } from "lucide-react";
import { LESSON_META, TYPE_META } from "@/components/visuals";
import { cn } from "@/lib/utils";
import type { CourseRowData } from "@/lib/my-learning";

/** LMS-style course row: cover tile, title, next item, progress, one clear action. */
export function CourseRow({ c }: { c: CourseRowData }) {
  const meta = TYPE_META[c.program.type];
  const TypeIcon = meta.icon;
  const completed = c.enrollment.status === "COMPLETED";
  const p = c.progress;
  const href = c.next?.href ?? `/learn/${c.program.slug}`;
  const NextIcon = c.next?.kind === "lesson" ? LESSON_META[c.next.type].icon : ClipboardList;

  return (
    <div className="card group flex flex-col gap-4 p-3 transition hover:border-black/20 sm:flex-row sm:items-center sm:p-3.5">
      <Link href={`/learn/${c.program.slug}`} className={cn("relative flex h-24 shrink-0 flex-col justify-between overflow-hidden rounded-[14px] p-3 sm:h-[5.5rem] sm:w-36", meta.cover)}>
        <span className={cn("badge w-fit font-mono text-[10px] tracking-wider uppercase", meta.chip)}>{meta.label}</span>
        <TypeIcon className={cn("size-7 self-end", meta.coverMuted)} />
      </Link>

      <div className="min-w-0 flex-1">
        <Link href={`/learn/${c.program.slug}`} className="line-clamp-1 font-semibold tracking-[-0.01em] hover:underline hover:decoration-lime hover:decoration-2 hover:underline-offset-4">
          {c.program.title}
        </Link>
        {completed ? (
          <p className="mt-1 flex items-center gap-1.5 text-sm text-ok"><CheckCircle2 className="size-4" />Completed</p>
        ) : c.next ? (
          <p className="mt-1 flex min-w-0 items-center gap-1.5 text-sm text-muted">
            <NextIcon className="size-4 shrink-0" />
            <span className="shrink-0">Up next:</span>
            <span className="truncate font-medium text-ink-soft">{c.next.title}</span>
          </p>
        ) : (
          <p className="mt-1 text-sm text-muted">All lessons and quizzes done{!p.attendanceOk && " · attendance below the minimum"}</p>
        )}
        <div className="mt-3 flex items-center gap-3">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-black/10">
            <div className={cn("bar-fill h-full rounded-full", completed ? "bg-ok" : "bg-ink")} style={{ width: `${p.percent}%` }} />
          </div>
          <span className="w-10 text-right font-mono text-xs font-semibold tabular-nums">{p.percent}%</span>
        </div>
        <p className="mt-1 font-mono text-[11px] tracking-wide text-muted">
          {p.lessonsDone}/{p.lessonsTotal} lessons · {p.quizzesPassed}/{p.quizzesTotal} quizzes
          {p.sessionsTotal > 0 && ` · ${p.attendancePercent}% attendance`}
        </p>
      </div>

      <Link href={completed ? `/learn/${c.program.slug}` : href}
        className={cn("shrink-0 self-stretch sm:self-center", completed ? "btn-ghost btn-sm" : "btn-primary btn-sm")}>
        {completed ? <><RotateCcw className="size-3.5" />Review</> : <>{p.percent === 0 ? "Start" : "Continue"}<ArrowRight className="size-3.5" /></>}
      </Link>
    </div>
  );
}
