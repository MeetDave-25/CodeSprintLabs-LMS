import Link from "next/link";
import type { Metadata } from "next";
import {
  ArrowRight, Award, BookOpenCheck, CalendarClock, ClipboardList, Compass, Hourglass, PlayCircle, QrCode, Target,
} from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { LESSON_META, ProgressRing, TYPE_META } from "@/components/visuals";
import { cn, formatDate } from "@/lib/utils";
import { leaderboard, userEngagement } from "@/lib/engagement";
import { BadgesPanel, LeaderboardTable, ProgressPanel } from "@/components/engagement";
import { myCourses, sessionWhen, upcomingSessions } from "@/lib/my-learning";
import { CourseRow } from "@/components/course-row";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const user = await requireUser();
  const [courses, certificates, attempts, sessions, engagement, board] = await Promise.all([
    myCourses(user.id),
    db.certificate.count({ where: { userId: user.id } }),
    db.quizAttempt.findMany({
      where: { userId: user.id, submittedAt: { not: null } },
      orderBy: { submittedAt: "desc" },
      take: 5,
      include: { quiz: { select: { title: true, program: { select: { slug: true, title: true } } } } },
    }),
    upcomingSessions(user.id),
    userEngagement(user.id),
    leaderboard({ days: 30, take: 5 }),
  ]);

  const resume = courses.inProgress[0] ?? null;
  const lessonsDone = courses.active.reduce((s, c) => s + c.progress.lessonsDone, 0);
  const avg = attempts.length ? Math.round(attempts.reduce((s, a) => s + a.percent, 0) / attempts.length) : null;
  const myRank = board.rankOf(user.id);
  const first = user.name.split(" ")[0];

  return (
    <div className="app-page">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Dashboard</p>
          <h1 className="mt-1 text-2xl font-bold tracking-[-0.03em] sm:text-3xl">Welcome back, {first}</h1>
          <p className="mt-1 text-sm text-muted">
            {engagement.streak.activeToday
              ? "You've already learned today. Nice work!"
              : resume ? "Pick up where you left off and keep your streak going." : "Find a programme to start learning."}
          </p>
        </div>
        <Link href="/programs" className="btn-ghost btn-sm"><Compass className="size-3.5" />Explore programs</Link>
      </header>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        {/* ───────── main column ───────── */}
        <div className="min-w-0 space-y-6">
          {resume ? <ContinueCard c={resume} /> : <StartCard />}

          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <MiniStat icon={BookOpenCheck} label="In progress" value={courses.inProgress.length} />
            <MiniStat icon={Target} label="Lessons done" value={lessonsDone} />
            <MiniStat icon={ClipboardList} label="Avg quiz score" value={avg === null ? "–" : `${avg}%`} />
            <MiniStat icon={Award} label="Certificates" value={certificates} href="/certificates" />
          </div>

          <section>
            <div className="mb-3 flex items-end justify-between">
              <h2 className="text-lg font-bold tracking-[-0.02em]">My courses</h2>
              {courses.active.length > 0 && <Link href="/courses" className="text-sm font-semibold hover:underline">View all <ArrowRight className="inline size-3.5" /></Link>}
            </div>
            {courses.active.length === 0 ? (
              <div className="card flex flex-col items-center p-10 text-center">
                <span className="grid size-12 place-items-center rounded-2xl bg-lime text-ink"><Compass className="size-6" /></span>
                <p className="mt-4 font-semibold">You haven&apos;t joined a programme yet</p>
                <p className="mt-1 max-w-sm text-sm text-muted">Browse workshops, FDPs and courses. If your college shared an access code, use it on the programme page.</p>
                <Link href="/programs" className="btn-primary btn-sm mt-5">Browse programs</Link>
              </div>
            ) : (
              <div className="space-y-3">
                {courses.active.slice(0, 4).map((c) => <CourseRow key={c.enrollment.id} c={c} />)}
              </div>
            )}
            {courses.pending.length > 0 && (
              <ul className="mt-3 space-y-2">
                {courses.pending.map((e) => (
                  <li key={e.id} className="flex items-center gap-3 rounded-2xl border border-dashed border-warn/40 bg-warn-soft/50 px-4 py-3 text-sm">
                    <Hourglass className="size-4 shrink-0 text-warn" />
                    <Link href={`/programs/${e.program.slug}`} className="flex-1 truncate font-medium hover:underline">{e.program.title}</Link>
                    <span className="badge-warn">Awaiting approval</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="card overflow-hidden">
            <div className="panel-title"><span>Recent quiz results</span></div>
            {attempts.length === 0 ? (
              <p className="px-5 py-6 text-sm text-muted">Your quiz scores will show up here after your first attempt.</p>
            ) : (
              <ul className="divide-y divide-line">
                {attempts.map((a) => (
                  <li key={a.id}>
                    <Link href={`/learn/${a.quiz.program.slug}/quiz/${a.quizId}/attempt/${a.id}`} className="flex items-center gap-4 px-5 py-3 transition hover:bg-paper">
                      <ProgressRing value={a.percent} size={40} stroke={4} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold">{a.quiz.title}</p>
                        <p className="truncate text-xs text-muted">{a.quiz.program.title} · {formatDate(a.submittedAt)}</p>
                      </div>
                      <span className={a.passed ? "badge-ok" : "badge-bad"}>{a.passed ? "Passed" : "Try again"}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* ───────── right rail ───────── */}
        <aside className="min-w-0 space-y-6">
          <ProgressPanel e={engagement} rank={myRank} />

          <section className="card overflow-hidden">
            <div className="panel-title"><span className="flex items-center gap-2"><CalendarClock className="size-4 text-muted" />Upcoming classes</span></div>
            {sessions.length === 0 ? (
              <p className="px-5 py-5 text-sm text-muted">No live classes scheduled. When your instructor adds one it shows up here.</p>
            ) : (
              <ul className="divide-y divide-line">
                {sessions.map((s) => {
                  const w = sessionWhen(s.startsAt);
                  return (
                    <li key={s.id} className="flex items-center gap-3 px-5 py-3">
                      <div className={cn("grid w-12 shrink-0 place-items-center rounded-xl py-1.5 text-center", s.open ? "bg-lime text-ink" : "bg-paper")}>
                        <span className="font-mono text-[10px] tracking-wider uppercase">{w.month}</span>
                        <span className="text-lg leading-none font-bold">{w.day}</span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold">{s.title}</p>
                        <p className="truncate text-xs text-muted">{w.weekday} {w.time} · {s.program.title}</p>
                      </div>
                      {s.open && <Link href={`/attend/${s.id}`} className="btn-primary btn-sm px-3" title="Check in"><QrCode className="size-3.5" />Check in</Link>}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="card overflow-hidden">
            <div className="panel-title">
              <span>Top learners · 30 days</span>
              <Link href="/leaderboard" className="text-xs font-semibold text-muted hover:text-ink">View all</Link>
            </div>
            <LeaderboardTable rows={board.rows} me={user.id} compact />
          </section>

          <BadgesPanel badges={engagement.badges} />
        </aside>
      </div>
    </div>
  );
}

function ContinueCard({ c }: { c: Awaited<ReturnType<typeof myCourses>>["inProgress"][number] }) {
  const meta = TYPE_META[c.program.type];
  const next = c.next;
  const NextIcon = next?.kind === "lesson" ? LESSON_META[next.type].icon : ClipboardList;
  return (
    <section className="surface-dark relative overflow-hidden rounded-[24px] p-5 text-[#f5f4ef] sm:p-7">
      <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[10px] tracking-[0.16em] text-[#f5f4ef]/50 uppercase">Continue learning</span>
            <span className={cn("badge font-mono text-[10px] tracking-wider uppercase", meta.dark ? "bg-lime text-ink" : "bg-white/10 text-[#f5f4ef]")}>{meta.label}</span>
          </div>
          <p className="mt-2 truncate text-sm text-[#f5f4ef]/65">{c.program.title}</p>
          {next ? (
            <>
              <h2 className="mt-1 text-xl leading-tight font-bold tracking-[-0.02em] sm:text-2xl">{next.title}</h2>
              <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#f5f4ef]/55">
                <span className="flex items-center gap-1.5"><NextIcon className="size-3.5" />{next.kind === "lesson" ? LESSON_META[next.type].label : "Quiz"}</span>
                {next.kind === "lesson" && <span>{next.module}</span>}
                {next.kind === "lesson" && next.durationMin && <span>{next.durationMin} min</span>}
              </p>
            </>
          ) : (
            <h2 className="mt-1 text-xl font-bold">Everything is done. Check your attendance to unlock the certificate.</h2>
          )}
          <div className="mt-5 flex items-center gap-3">
            <div className="h-2 max-w-sm flex-1 overflow-hidden rounded-full bg-white/10">
              <div className="bar-fill h-full rounded-full bg-lime" style={{ width: `${c.progress.percent}%` }} />
            </div>
            <span className="font-mono text-xs tabular-nums text-[#f5f4ef]/70">{c.progress.percent}% complete</span>
          </div>
        </div>
        <div className="flex shrink-0 gap-2 sm:flex-col">
          <Link href={next?.href ?? `/learn/${c.program.slug}`} className="btn-accent flex-1 sm:flex-none"><PlayCircle className="size-4" />{c.progress.percent === 0 ? "Start" : "Resume"}</Link>
          <Link href={`/learn/${c.program.slug}`} className="btn-glass flex-1 whitespace-nowrap sm:flex-none">Overview</Link>
        </div>
      </div>
    </section>
  );
}

function StartCard() {
  return (
    <section className="surface-dark relative overflow-hidden rounded-[24px] p-6 text-[#f5f4ef] sm:p-8">
      <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-mono text-[10px] tracking-[0.16em] text-[#f5f4ef]/50 uppercase">Get started</p>
          <h2 className="mt-2 text-2xl font-bold tracking-[-0.02em]">Join your first workshop, FDP or course</h2>
          <p className="mt-1 text-sm text-[#f5f4ef]/60">Recordings, notes, quizzes and a certificate, all in one place.</p>
        </div>
        <Link href="/programs" className="btn-accent shrink-0"><Compass className="size-4" />Browse programs</Link>
      </div>
    </section>
  );
}

function MiniStat({ icon: Icon, label, value, href }: { icon: typeof Award; label: string; value: React.ReactNode; href?: string }) {
  const body = (
    <>
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-paper text-ink"><Icon className="size-[18px]" /></span>
      <div className="min-w-0">
        <p className="text-xl leading-none font-bold tracking-[-0.02em] tabular-nums">{value}</p>
        <p className="mt-1 truncate text-xs text-muted">{label}</p>
      </div>
    </>
  );
  const cls = "card flex items-center gap-3 p-3.5";
  return href ? <Link href={href} className={cn(cls, "transition hover:border-black/20")}>{body}</Link> : <div className={cls}>{body}</div>;
}

