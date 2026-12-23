import "server-only";
import { db } from "@/lib/db";
import { certificateCode } from "@/lib/utils";

export type ProgramProgress = {
  lessonsDone: number;
  lessonsTotal: number;
  quizzesPassed: number;
  quizzesTotal: number;
  percent: number;
  /** class sessions held / attended, and whether the program's attendance rule is met */
  sessionsTotal: number;
  sessionsAttended: number;
  attendancePercent: number;
  minAttendance: number;
  attendanceOk: boolean;
  complete: boolean;
};

export async function getProgramProgress(userId: string, programId: string): Promise<ProgramProgress> {
  const [lessonsTotal, lessonsDone, quizzes, program, sessionsTotal, sessionsAttended] = await Promise.all([
    db.lesson.count({ where: { module: { programId } } }),
    db.lessonProgress.count({ where: { userId, lesson: { module: { programId } } } }),
    db.quiz.findMany({
      where: { programId, published: true },
      select: { id: true, attempts: { where: { userId, passed: true }, select: { id: true }, take: 1 } },
    }),
    db.program.findUnique({ where: { id: programId }, select: { minAttendance: true } }),
    db.classSession.count({ where: { programId } }),
    db.attendance.count({ where: { userId, session: { programId } } }),
  ]);
  const quizzesTotal = quizzes.length;
  const quizzesPassed = quizzes.filter((q) => q.attempts.length > 0).length;
  const total = lessonsTotal + quizzesTotal;
  const done = lessonsDone + quizzesPassed;
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);
  const minAttendance = program?.minAttendance ?? 0;
  const attendancePercent = sessionsTotal === 0 ? 100 : Math.round((sessionsAttended / sessionsTotal) * 100);
  const attendanceOk = minAttendance === 0 || sessionsTotal === 0 || attendancePercent >= minAttendance;
  return {
    lessonsDone, lessonsTotal, quizzesPassed, quizzesTotal, percent,
    sessionsTotal, sessionsAttended, attendancePercent, minAttendance, attendanceOk,
    complete: total > 0 && done >= total && attendanceOk,
  };
}

/** Marks the enrollment complete and issues a certificate once every lesson and quiz is done. */
export async function syncCompletion(userId: string, programId: string) {
  const enrollment = await db.enrollment.findUnique({
    where: { userId_programId: { userId, programId } },
    include: { program: { select: { certificateEnabled: true } } },
  });
  if (!enrollment || (enrollment.status !== "ACTIVE" && enrollment.status !== "COMPLETED")) return;

  const progress = await getProgramProgress(userId, programId);
  if (!progress.complete) return;

  if (enrollment.status === "ACTIVE") {
    await db.enrollment.update({
      where: { id: enrollment.id },
      data: { status: "COMPLETED", completedAt: new Date() },
    });
  }
  if (enrollment.program.certificateEnabled) {
    const existing = await db.certificate.findUnique({ where: { userId_programId: { userId, programId } } });
    if (!existing) {
      await db.certificate.create({ data: { userId, programId, code: certificateCode() } });
    }
  }
}
