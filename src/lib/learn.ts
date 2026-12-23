import "server-only";
import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser, isStaff } from "@/lib/auth";

/** Loads a program for the learning area and checks the user may open it. */
export const loadLearning = cache(async (slug: string) => {
  const user = await requireUser();
  const program = await db.program.findUnique({
    where: { slug },
    include: {
      modules: {
        orderBy: { order: "asc" },
        include: { lessons: { orderBy: { order: "asc" }, select: { id: true, title: true, type: true, durationMin: true } } },
      },
      quizzes: {
        where: { published: true },
        orderBy: { order: "asc" },
        select: { id: true, title: true, passPercent: true, timeLimitMin: true, maxAttempts: true, _count: { select: { questions: true } } },
      },
    },
  });
  if (!program) notFound();

  const enrollment = await db.enrollment.findUnique({
    where: { userId_programId: { userId: user.id, programId: program.id } },
  });
  const allowed = enrollment && (enrollment.status === "ACTIVE" || enrollment.status === "COMPLETED");
  if (!allowed && !isStaff(user.role)) redirect(`/programs/${slug}`);

  const [done, passed] = await Promise.all([
    db.lessonProgress.findMany({
      where: { userId: user.id, lesson: { module: { programId: program.id } } },
      select: { lessonId: true },
    }),
    db.quizAttempt.findMany({
      where: { userId: user.id, passed: true, quiz: { programId: program.id } },
      select: { quizId: true },
    }),
  ]);
  const lessons = program.modules.flatMap((m) => m.lessons);
  return {
    user,
    program,
    enrollment,
    lessons,
    doneLessons: new Set(done.map((d) => d.lessonId)),
    passedQuizzes: new Set(passed.map((p) => p.quizId)),
  };
});
