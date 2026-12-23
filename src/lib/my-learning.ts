import "server-only";
import { db } from "@/lib/db";
import { getProgramProgress, type ProgramProgress } from "@/lib/progress";
import type { LessonType } from "@/generated/prisma/enums";

export type NextItem =
  | { kind: "lesson"; id: string; title: string; type: LessonType; module: string; durationMin: number | null; href: string }
  | { kind: "quiz"; id: string; title: string; href: string };

export type CourseRowData = Awaited<ReturnType<typeof myCourses>>["active"][number];

/** Everything the learner is enrolled in, with progress and the exact next lesson or quiz to open. */
export async function myCourses(userId: string) {
  const enrollments = await db.enrollment.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    include: { program: { include: { _count: { select: { modules: true, quizzes: true } } } } },
  });
  const activeEnrollments = enrollments.filter((e) => e.status === "ACTIVE" || e.status === "COMPLETED");

  const active = await Promise.all(
    activeEnrollments.map(async (e) => {
      const programId = e.programId;
      const [progress, lessons, done, quizzes] = await Promise.all([
        getProgramProgress(userId, programId),
        db.lesson.findMany({
          where: { module: { programId } },
          orderBy: [{ module: { order: "asc" } }, { order: "asc" }],
          select: { id: true, title: true, type: true, durationMin: true, module: { select: { title: true } } },
        }),
        db.lessonProgress.findMany({ where: { userId, lesson: { module: { programId } } }, select: { lessonId: true } }),
        db.quiz.findMany({
          where: { programId, published: true },
          orderBy: { order: "asc" },
          select: { id: true, title: true, attempts: { where: { userId, passed: true }, select: { id: true }, take: 1 } },
        }),
      ]);
      const doneSet = new Set(done.map((d) => d.lessonId));
      const slug = e.program.slug;
      const lesson = lessons.find((l) => !doneSet.has(l.id));
      const quiz = quizzes.find((q) => q.attempts.length === 0);
      const next: NextItem | null = lesson
        ? { kind: "lesson", id: lesson.id, title: lesson.title, type: lesson.type, module: lesson.module.title, durationMin: lesson.durationMin, href: `/learn/${slug}/lesson/${lesson.id}` }
        : quiz
          ? { kind: "quiz", id: quiz.id, title: quiz.title, href: `/learn/${slug}/quiz/${quiz.id}` }
          : null;
      return { enrollment: e, program: e.program, progress: progress as ProgramProgress, next };
    }),
  );

  // In-progress first (most progress first), then completed.
  active.sort((a, b) => {
    const aDone = a.enrollment.status === "COMPLETED" ? 1 : 0;
    const bDone = b.enrollment.status === "COMPLETED" ? 1 : 0;
    return aDone - bDone || b.progress.percent - a.progress.percent;
  });

  return {
    active,
    inProgress: active.filter((c) => c.enrollment.status === "ACTIVE"),
    completed: active.filter((c) => c.enrollment.status === "COMPLETED"),
    pending: enrollments.filter((e) => e.status === "PENDING"),
  };
}

/** Today's and future class sessions of the programmes the learner is in. */
export async function upcomingSessions(userId: string, take = 4) {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  return db.classSession.findMany({
    where: {
      OR: [{ startsAt: { gte: startOfToday } }, { open: true }],
      program: { enrollments: { some: { userId, status: { in: ["ACTIVE", "COMPLETED"] } } } },
    },
    orderBy: { startsAt: "asc" },
    take,
    select: { id: true, title: true, startsAt: true, open: true, program: { select: { title: true, slug: true } } },
  });
}

const IST = "Asia/Kolkata";
export function sessionWhen(d: Date) {
  return {
    day: new Intl.DateTimeFormat("en-IN", { day: "2-digit", timeZone: IST }).format(d),
    month: new Intl.DateTimeFormat("en-IN", { month: "short", timeZone: IST }).format(d),
    time: new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", timeZone: IST }).format(d),
    weekday: new Intl.DateTimeFormat("en-IN", { weekday: "short", timeZone: IST }).format(d),
  };
}
