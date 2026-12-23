import Link from "next/link";
import type { Metadata } from "next";
import { Award, CalendarCheck, ClipboardList, Download, GraduationCap, Trophy, Users } from "lucide-react";
import { db } from "@/lib/db";
import { requireCollegeAccess } from "@/lib/auth";
import { collegeReport } from "@/lib/college-report";
import { EmptyState, ProgressBar, Stat } from "@/components/ui";
import { cn, PROGRAM_TYPE_LABEL } from "@/lib/utils";

export const metadata: Metadata = { title: "College report" };

const STATUS = { ACTIVE: "badge-brand", COMPLETED: "badge-ok", PENDING: "badge-warn", REJECTED: "badge-bad" } as const;

export default async function CollegePage(props: PageProps<"/college">) {
  const sp = await props.searchParams;
  const { user, collegeId } = await requireCollegeAccess(typeof sp.id === "string" ? sp.id : undefined);
  const [report, colleges] = await Promise.all([
    collegeReport(collegeId),
    user.role === "ADMIN" ? db.college.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }) : Promise.resolve([]),
  ]);
  if (!report) return <div className="app-page"><EmptyState title="College not found" body="It may have been removed." /></div>;
  const { college, rows, byProgram, totals } = report;
  const program = typeof sp.program === "string" ? sp.program : "";
  const shown = program ? rows.filter((r) => r.program.id === program) : rows;
  const q = (extra: Record<string, string>) => {
    const p = new URLSearchParams({ ...(user.role === "ADMIN" && { id: collegeId }), ...(program && { program }), ...extra });
    return `?${p.toString()}`;
  };

  return (
    <div className="app-page">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow flex items-center gap-2"><span className="size-1.5 rounded-full bg-[#65a30d]" />College report{college.city && ` · ${college.city}`}</p>
          <h1 className="mt-3 text-4xl leading-[1.02] font-bold tracking-[-0.04em] sm:text-5xl">{college.name}</h1>
          <p className="mt-2 text-ink-soft">Progress, quiz scores and attendance of your learners across CodeSprint Labs programs.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {colleges.length > 1 && (
            <form className="flex gap-2">
              <select name="id" defaultValue={collegeId} className="input h-10 w-auto py-0 text-sm" aria-label="College">
                {colleges.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <button className="btn-ghost btn-sm">Open</button>
            </form>
          )}
          {rows.length > 0 && <a href={`/college/export${q({})}`} className="btn-primary"><Download className="size-4" />Download CSV</a>}
        </div>
      </div>

      <div className="mb-8 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Stat label="Learners" value={totals.learners} sub={`${totals.activeLearners} enrolled in a program`} icon={Users} />
        <Stat label="Completed" value={totals.completed} sub={`of ${totals.enrollments} enrollments`} icon={Trophy} tone="ok" />
        <Stat label="Avg quiz score" value={totals.avgQuiz === null ? "–" : `${totals.avgQuiz}%`} sub="best attempt per quiz" icon={ClipboardList} tone="info" />
        <Stat label="Avg attendance" value={totals.avgAttendance === null ? "–" : `${totals.avgAttendance}%`} sub={`${totals.certificates} certificates earned`} icon={CalendarCheck} tone="warn" />
      </div>

      {rows.length === 0 ? (
        <EmptyState icon={GraduationCap} title="No enrollments yet" body="Learners appear here once they sign up with this college selected and join a program." />
      ) : (
        <>
          <h2 className="mb-3 text-xl font-bold tracking-[-0.02em]">By program</h2>
          <div className="card mb-10 overflow-x-auto">
            <table className="table table-cards">
              <thead><tr><th>Program</th><th>Enrolled</th><th>Completed</th><th>Avg progress</th><th>Avg quiz</th><th>Attendance</th><th></th></tr></thead>
              <tbody>
                {byProgram.map((p) => (
                  <tr key={p.program.id}>
                    <td><p className="font-semibold">{p.program.title}</p><p className="text-xs text-muted">{PROGRAM_TYPE_LABEL[p.program.type as keyof typeof PROGRAM_TYPE_LABEL]}{p.pending > 0 && ` · ${p.pending} pending`}</p></td>
                    <td>{p.enrolled}</td>
                    <td>{p.completed}</td>
                    <td className="min-w-36"><div className="flex items-center gap-2"><ProgressBar value={p.avgProgress ?? 0} /><span className="w-10 text-right text-xs tabular-nums">{p.avgProgress ?? 0}%</span></div></td>
                    <td>{p.avgQuiz === null ? "–" : `${p.avgQuiz}%`}</td>
                    <td>{p.avgAttendance === null ? "–" : `${p.avgAttendance}%`}</td>
                    <td><Link href={q({ program: p.program.id })} className="text-sm font-semibold hover:underline">Learners →</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold tracking-[-0.02em]">Learners {program && <span className="text-base font-normal text-muted">· {shown[0]?.program.title}</span>}</h2>
            {program && <Link href={`?${new URLSearchParams(user.role === "ADMIN" ? { id: collegeId } : {}).toString()}`} className="btn-ghost btn-sm">Show all programs</Link>}
          </div>
          <div className="card overflow-x-auto">
            <table className="table table-cards">
              <thead><tr><th>Learner</th><th>Program</th><th>Progress</th><th>Quiz</th><th>Attendance</th><th>Status</th></tr></thead>
              <tbody>
                {shown.map((r) => (
                  <tr key={`${r.user.id}-${r.program.id}`}>
                    <td><p className="font-medium">{r.user.name}</p><p className="text-xs text-muted">{r.user.email}</p></td>
                    <td className="max-w-56"><p className="truncate">{r.program.title}</p></td>
                    <td className="min-w-36"><div className="flex items-center gap-2"><ProgressBar value={r.progress} /><span className="w-10 text-right text-xs tabular-nums">{r.progress}%</span></div>
                      <p className="text-xs text-muted">{r.lessonsDone}/{r.lessonsTotal} lessons</p></td>
                    <td className={cn(r.bestQuiz !== null && r.bestQuiz < 50 && "text-bad")}>{r.bestQuiz === null ? "–" : `${r.bestQuiz}%`}</td>
                    <td className={cn(r.attendance !== null && r.attendance < 75 && "text-warn")}>{r.attendance === null ? "–" : `${r.attendance}%`}</td>
                    <td>
                      <span className={STATUS[r.status as keyof typeof STATUS]}>{r.status.toLowerCase()}</span>
                      {r.certificate && <Link href={`/certificate/${r.certificate}`} className="ml-2 inline-flex items-center gap-1 text-xs font-semibold hover:underline"><Award className="size-3.5" />cert</Link>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
