import "server-only";
import { db } from "@/lib/db";

/** Per-learner progress and best quiz scores for one program. */
export async function programReport(programId: string) {
  const [enrollments, lessonTotal, quizzes, progress, attempts, certs] = await Promise.all([
    db.enrollment.findMany({
      where: { programId },
      orderBy: { createdAt: "desc" },
      include: { user: { select: { id: true, name: true, email: true, role: true, institution: true, phone: true } } },
    }),
    db.lesson.count({ where: { module: { programId } } }),
    db.quiz.findMany({ where: { programId, published: true }, orderBy: { order: "asc" }, select: { id: true, title: true } }),
    db.lessonProgress.groupBy({ by: ["userId"], where: { lesson: { module: { programId } } }, _count: true }),
    db.quizAttempt.groupBy({
      by: ["userId", "quizId"],
      where: { submittedAt: { not: null }, quiz: { programId } },
      _max: { percent: true },
    }),
    db.certificate.findMany({ where: { programId }, select: { userId: true, code: true } }),
  ]);
  const lessonsDone = new Map(progress.map((p) => [p.userId, p._count]));
  const best = new Map(attempts.map((a) => [`${a.userId}:${a.quizId}`, a._max.percent ?? 0]));
  const certBy = new Map(certs.map((c) => [c.userId, c.code]));

  const rows = enrollments.map((e) => {
    const done = lessonsDone.get(e.userId) ?? 0;
    const scores = quizzes.map((q) => best.get(`${e.userId}:${q.id}`) ?? null);
    const lessonPct = lessonTotal ? Math.round((done / lessonTotal) * 100) : 0;
    return { enrollment: e, user: e.user, lessonsDone: done, lessonPct, scores, certificate: certBy.get(e.userId) ?? null };
  });
  return { rows, lessonTotal, quizzes };
}
