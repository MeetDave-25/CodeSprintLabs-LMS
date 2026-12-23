import "server-only";
import { db } from "@/lib/db";
import type { ActivityDay } from "@/components/activity-chart";

type Scope = { instructorId?: string }; // from programScope()

const DAY = 86_400_000;
const IST = "Asia/Kolkata";
const dayKey = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: IST }).format(d);

/** KPIs with this-week vs last-week change, 14-day activity, and things that need a staff action. */
export async function adminOverview(scope: Scope) {
  const now = Date.now();
  const since14 = new Date(now - 14 * DAY);
  const since7 = new Date(now - 7 * DAY);
  const programWhere = { program: scope };

  const [
    programs, learners, pendingByProgram, certs, certs7, quizAgg, passed,
    enroll7, enrollPrev7, lessonsRecent, quizzesRecent, openSessions, recentAttempts, recentEnrollments,
  ] = await Promise.all([
    db.program.findMany({
      where: scope,
      orderBy: { createdAt: "desc" },
      include: {
        _count: { select: { certificates: true, quizzes: true } },
        enrollments: { select: { status: true } },
        modules: { select: { _count: { select: { lessons: true } } } },
      },
    }),
    db.enrollment.findMany({ where: { ...programWhere, status: { in: ["ACTIVE", "COMPLETED"] } }, distinct: ["userId"], select: { userId: true } }),
    db.enrollment.groupBy({ by: ["programId"], where: { ...programWhere, status: "PENDING" }, _count: true }),
    db.certificate.count({ where: programWhere }),
    db.certificate.count({ where: { ...programWhere, issuedAt: { gte: since7 } } }),
    db.quizAttempt.aggregate({ where: { submittedAt: { not: null }, quiz: programWhere }, _avg: { percent: true }, _count: true }),
    db.quizAttempt.count({ where: { submittedAt: { not: null }, passed: true, quiz: programWhere } }),
    db.enrollment.count({ where: { ...programWhere, createdAt: { gte: since7 } } }),
    db.enrollment.count({ where: { ...programWhere, createdAt: { gte: new Date(now - 14 * DAY), lt: since7 } } }),
    db.lessonProgress.findMany({ where: { completedAt: { gte: since14 }, lesson: { module: programWhere } }, select: { completedAt: true } }),
    db.quizAttempt.findMany({ where: { submittedAt: { gte: since14 }, quiz: programWhere }, select: { submittedAt: true } }),
    db.classSession.findMany({ where: { ...programWhere, open: true }, select: { id: true, title: true, program: { select: { id: true, title: true } } } }),
    db.quizAttempt.findMany({
      where: { submittedAt: { not: null }, quiz: programWhere },
      orderBy: { submittedAt: "desc" },
      take: 6,
      select: { id: true, percent: true, passed: true, submittedAt: true, user: { select: { name: true } }, quiz: { select: { title: true } } },
    }),
    db.enrollment.findMany({
      where: programWhere,
      orderBy: { createdAt: "desc" },
      take: 6,
      select: { id: true, status: true, createdAt: true, user: { select: { name: true } }, program: { select: { id: true, title: true } } },
    }),
  ]);

  // 14 daily buckets (IST), oldest first
  const days: ActivityDay[] = [];
  const index = new Map<string, number>();
  for (let i = 13; i >= 0; i--) {
    const d = new Date(now - i * DAY);
    const key = dayKey(d);
    index.set(key, days.length);
    days.push({
      key,
      label: new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: IST }).format(d),
      weekday: new Intl.DateTimeFormat("en-IN", { weekday: "short", timeZone: IST }).format(d),
      lessons: 0,
      quizzes: 0,
    });
  }
  for (const l of lessonsRecent) { const i = index.get(dayKey(l.completedAt)); if (i !== undefined) days[i].lessons++; }
  for (const q of quizzesRecent) { if (!q.submittedAt) continue; const i = index.get(dayKey(q.submittedAt)); if (i !== undefined) days[i].quizzes++; }
  const lessons7 = days.slice(7).reduce((s, d) => s + d.lessons, 0);
  const lessonsPrev7 = days.slice(0, 7).reduce((s, d) => s + d.lessons, 0);

  const titleOf = (id: string) => programs.find((p) => p.id === id)?.title ?? "Program";
  const attention = [
    ...pendingByProgram.map((p) => ({
      kind: "pending" as const, id: `p-${p.programId}`, href: `/admin/programs/${p.programId}/learners`,
      title: `${p._count} enrollment request${p._count === 1 ? "" : "s"}`, sub: titleOf(p.programId), action: "Review",
    })),
    ...openSessions.map((s) => ({
      kind: "live" as const, id: `s-${s.id}`, href: `/present/attendance/${s.id}`,
      title: `Attendance open: ${s.title}`, sub: s.program.title, action: "Show QR",
    })),
    ...programs.filter((p) => !p.published).map((p) => ({
      kind: "draft" as const, id: `d-${p.id}`, href: `/admin/programs/${p.id}`,
      title: "Draft, not visible to learners", sub: p.title, action: "Publish",
    })),
    ...programs.filter((p) => p.modules.reduce((n, m) => n + m._count.lessons, 0) === 0).map((p) => ({
      kind: "empty" as const, id: `e-${p.id}`, href: `/admin/programs/${p.id}/content`,
      title: "No lessons yet", sub: p.title, action: "Add content",
    })),
  ];

  const table = programs.map((p) => {
    const active = p.enrollments.filter((e) => e.status === "ACTIVE" || e.status === "COMPLETED").length;
    const done = p.enrollments.filter((e) => e.status === "COMPLETED").length;
    const lessons = p.modules.reduce((n, m) => n + m._count.lessons, 0);
    return { id: p.id, title: p.title, type: p.type, published: p.published, active, done, lessons, quizzes: p._count.quizzes, certs: p._count.certificates };
  });

  const feed = [
    ...recentAttempts.map((a) => ({
      id: `a-${a.id}`, at: a.submittedAt!, who: a.user.name,
      text: `${a.passed ? "passed" : "attempted"} ${a.quiz.title}`, tag: `${a.percent}%`, tone: a.passed ? "ok" : "bad",
    })),
    ...recentEnrollments.map((e) => ({
      id: `e-${e.id}`, at: e.createdAt, who: e.user.name,
      text: `${e.status === "PENDING" ? "requested to join" : "joined"} ${e.program.title}`, tag: e.status === "PENDING" ? "Pending" : "Joined", tone: e.status === "PENDING" ? "warn" : "muted",
    })),
  ].sort((a, b) => b.at.getTime() - a.at.getTime()).slice(0, 8);

  return {
    kpi: {
      programs: programs.length,
      published: programs.filter((p) => p.published).length,
      learners: learners.length,
      enroll7, enrollPrev7,
      lessons7, lessonsPrev7,
      attempts: quizAgg._count,
      avgScore: Math.round(quizAgg._avg.percent ?? 0),
      passRate: quizAgg._count ? Math.round((passed / quizAgg._count) * 100) : 0,
      certs, certs7,
    },
    days, attention, table, feed,
  };
}
