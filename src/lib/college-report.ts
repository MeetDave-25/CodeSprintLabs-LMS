import "server-only";
import { db } from "@/lib/db";

export type CollegeRow = {
  user: { id: string; name: string; email: string; role: string };
  program: { id: string; title: string; slug: string; type: string };
  status: string;
  lessonsDone: number;
  lessonsTotal: number;
  progress: number; // % of lessons + quizzes
  bestQuiz: number | null; // average of best % per quiz attempted
  attendance: number | null; // % of sessions, null when the program has none
  certificate: string | null;
  enrolledAt: Date;
};

/** Every enrollment of every learner linked to a college, with progress, quiz and attendance figures. */
export async function collegeReport(collegeId: string) {
  const college = await db.college.findUnique({ where: { id: collegeId } });
  if (!college) return null;

  const enrollments = await db.enrollment.findMany({
    where: { user: { collegeId } },
    orderBy: [{ program: { title: "asc" } }, { user: { name: "asc" } }],
    select: {
      status: true, createdAt: true,
      user: { select: { id: true, name: true, email: true, role: true } },
      program: { select: { id: true, title: true, slug: true, type: true } },
    },
  });
  const userIds = [...new Set(enrollments.map((e) => e.user.id))];
  const programIds = [...new Set(enrollments.map((e) => e.program.id))];

  const [modules, quizzes, progress, attempts, sessions, attendance, certificates, learnerCount] = await Promise.all([
    db.module.findMany({ where: { programId: { in: programIds } }, select: { programId: true, _count: { select: { lessons: true } } } }),
    db.quiz.findMany({ where: { programId: { in: programIds }, published: true }, select: { id: true, programId: true } }),
    db.lessonProgress.findMany({ where: { userId: { in: userIds }, lesson: { module: { programId: { in: programIds } } } }, select: { userId: true, lesson: { select: { module: { select: { programId: true } } } } } }),
    db.quizAttempt.findMany({ where: { userId: { in: userIds }, submittedAt: { not: null }, quiz: { programId: { in: programIds } } }, select: { userId: true, quizId: true, percent: true, passed: true, quiz: { select: { programId: true } } } }),
    db.classSession.groupBy({ by: ["programId"], where: { programId: { in: programIds } }, _count: true }),
    db.attendance.findMany({ where: { userId: { in: userIds }, session: { programId: { in: programIds } } }, select: { userId: true, session: { select: { programId: true } } } }),
    db.certificate.findMany({ where: { userId: { in: userIds }, programId: { in: programIds } }, select: { userId: true, programId: true, code: true } }),
    db.user.count({ where: { collegeId, role: { in: ["STUDENT", "FACULTY"] } } }),
  ]);

  const key = (u: string, p: string) => `${u}:${p}`;
  const lessonsTotal = new Map<string, number>();
  for (const m of modules) lessonsTotal.set(m.programId, (lessonsTotal.get(m.programId) ?? 0) + m._count.lessons);
  const quizTotal = new Map<string, number>();
  for (const q of quizzes) quizTotal.set(q.programId, (quizTotal.get(q.programId) ?? 0) + 1);
  const done = new Map<string, number>();
  for (const p of progress) { const k = key(p.userId, p.lesson.module.programId); done.set(k, (done.get(k) ?? 0) + 1); }

  const best = new Map<string, Map<string, { percent: number; passed: boolean }>>(); // user:program -> quiz -> best
  for (const a of attempts) {
    const k = key(a.userId, a.quiz.programId);
    const m = best.get(k) ?? new Map();
    const prev = m.get(a.quizId);
    if (!prev || a.percent > prev.percent) m.set(a.quizId, { percent: a.percent, passed: prev?.passed || a.passed });
    best.set(k, m);
  }
  const sessionTotal = new Map(sessions.map((s) => [s.programId, s._count]));
  const attended = new Map<string, number>();
  for (const a of attendance) { const k = key(a.userId, a.session.programId); attended.set(k, (attended.get(k) ?? 0) + 1); }
  const cert = new Map(certificates.map((c) => [key(c.userId, c.programId), c.code]));

  const rows: CollegeRow[] = enrollments.map((e) => {
    const k = key(e.user.id, e.program.id);
    const lt = lessonsTotal.get(e.program.id) ?? 0;
    const ld = done.get(k) ?? 0;
    const qs = best.get(k);
    const passed = qs ? [...qs.values()].filter((x) => x.passed).length : 0;
    const qt = quizTotal.get(e.program.id) ?? 0;
    const st = sessionTotal.get(e.program.id) ?? 0;
    return {
      user: e.user,
      program: e.program,
      status: e.status,
      lessonsDone: ld,
      lessonsTotal: lt,
      progress: lt + qt ? Math.round(((ld + passed) / (lt + qt)) * 100) : 0,
      bestQuiz: qs && qs.size ? Math.round([...qs.values()].reduce((n, x) => n + x.percent, 0) / qs.size) : null,
      attendance: st ? Math.round(((attended.get(k) ?? 0) / st) * 100) : null,
      certificate: cert.get(k) ?? null,
      enrolledAt: e.createdAt,
    };
  });

  const avg = (xs: (number | null)[]) => { const v = xs.filter((x): x is number => x !== null); return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null; };
  const byProgram = programIds.map((pid) => {
    const r = rows.filter((x) => x.program.id === pid);
    return {
      program: r[0].program,
      enrolled: r.filter((x) => x.status === "ACTIVE" || x.status === "COMPLETED").length,
      pending: r.filter((x) => x.status === "PENDING").length,
      completed: r.filter((x) => x.status === "COMPLETED").length,
      avgProgress: avg(r.map((x) => x.progress)),
      avgQuiz: avg(r.map((x) => x.bestQuiz)),
      avgAttendance: avg(r.map((x) => x.attendance)),
    };
  });

  return {
    college,
    rows,
    byProgram,
    totals: {
      learners: learnerCount,
      activeLearners: userIds.length,
      enrollments: rows.filter((r) => r.status === "ACTIVE" || r.status === "COMPLETED").length,
      completed: rows.filter((r) => r.status === "COMPLETED").length,
      certificates: certificates.length,
      avgQuiz: avg(rows.map((r) => r.bestQuiz)),
      avgAttendance: avg(rows.map((r) => r.attendance)),
    },
  };
}
