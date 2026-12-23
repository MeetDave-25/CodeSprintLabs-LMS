import Link from "next/link";
import type { Metadata } from "next";
import { Compass, Hourglass } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { myCourses } from "@/lib/my-learning";
import { CourseRow } from "@/components/course-row";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "My courses" };

const TABS = [
  { v: "all", label: "All" },
  { v: "progress", label: "In progress" },
  { v: "done", label: "Completed" },
] as const;

export default async function CoursesPage(props: PageProps<"/courses">) {
  const user = await requireUser();
  const sp = await props.searchParams;
  const tab = TABS.some((t) => t.v === sp.tab) ? (sp.tab as (typeof TABS)[number]["v"]) : "all";
  const courses = await myCourses(user.id);
  const list = tab === "progress" ? courses.inProgress : tab === "done" ? courses.completed : courses.active;
  const count = { all: courses.active.length, progress: courses.inProgress.length, done: courses.completed.length };

  return (
    <div className="app-page max-w-5xl">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Learn</p>
          <h1 className="mt-1 text-2xl font-bold tracking-[-0.03em] sm:text-3xl">My courses</h1>
          <p className="mt-1 text-sm text-muted">Workshops, FDPs and courses you&apos;ve joined.</p>
        </div>
        <Link href="/programs" className="btn-ghost btn-sm"><Compass className="size-3.5" />Find more</Link>
      </header>

      <nav className="mb-5 flex gap-1 border-b border-line" aria-label="Filter courses">
        {TABS.map((t) => (
          <Link key={t.v} href={t.v === "all" ? "/courses" : `/courses?tab=${t.v}`}
            aria-current={tab === t.v ? "page" : undefined}
            className={cn("-mb-px flex items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-medium transition",
              tab === t.v ? "border-ink text-ink" : "border-transparent text-muted hover:text-ink")}>
            {t.label}
            <span className={cn("rounded-full px-1.5 font-mono text-[11px]", tab === t.v ? "bg-ink text-lime" : "bg-paper-2 text-ink-soft")}>{count[t.v]}</span>
          </Link>
        ))}
      </nav>

      {list.length === 0 ? (
        <div className="card p-10 text-center">
          <p className="font-semibold">{tab === "done" ? "No completed courses yet" : "Nothing here yet"}</p>
          <p className="mt-1 text-sm text-muted">{tab === "done" ? "Finish every lesson and quiz in a course to complete it." : "Join a programme to see it here."}</p>
          {tab !== "done" && <Link href="/programs" className="btn-primary btn-sm mt-5">Browse programs</Link>}
        </div>
      ) : (
        <div className="space-y-3">{list.map((c) => <CourseRow key={c.enrollment.id} c={c} />)}</div>
      )}

      {courses.pending.length > 0 && tab !== "done" && (
        <section className="mt-8">
          <h2 className="mb-3 text-sm font-semibold">Waiting for approval</h2>
          <ul className="space-y-2">
            {courses.pending.map((e) => (
              <li key={e.id} className="flex items-center gap-3 rounded-2xl border border-dashed border-warn/40 bg-warn-soft/50 px-4 py-3 text-sm">
                <Hourglass className="size-4 shrink-0 text-warn" />
                <Link href={`/programs/${e.program.slug}`} className="flex-1 truncate font-medium hover:underline">{e.program.title}</Link>
                <span className="badge-warn">Pending</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
