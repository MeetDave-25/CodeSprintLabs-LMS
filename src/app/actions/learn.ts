"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser, isStaff } from "@/lib/auth";
import { syncCompletion } from "@/lib/progress";
import { shuffle, DEADLINE_GRACE_MS, parseAnswers } from "@/lib/quiz";
import { finalizeAttempt } from "@/lib/attempts";

export type EnrollState = { error?: string; message?: string } | undefined;

export async function enroll(_: EnrollState, formData: FormData): Promise<EnrollState> {
  const user = await requireUser();
  const programId = String(formData.get("programId") ?? "");
  const code = String(formData.get("accessCode") ?? "").trim();

  const program = await db.program.findUnique({ where: { id: programId } });
  if (!program || !program.published) return { error: "This program is not open for enrollment." };

  if (program.audience === "FACULTY" && user.role === "STUDENT") {
    return { error: "This program is only for faculty members." };
  }

  const existing = await db.enrollment.findUnique({
    where: { userId_programId: { userId: user.id, programId } },
  });
  if (existing && existing.status !== "REJECTED") redirect(`/learn/${program.slug}`);

  if (program.enrollMode === "CODE" && !isStaff(user.role)) {
    if (!program.accessCode || code.toUpperCase() !== program.accessCode.toUpperCase()) {
      return { error: "That access code is not correct. Ask your coordinator for the code." };
    }
  }

  const status = program.enrollMode === "APPROVAL" && !isStaff(user.role) ? "PENDING" : "ACTIVE";
  await db.enrollment.upsert({
    where: { userId_programId: { userId: user.id, programId } },
    create: { userId: user.id, programId, status },
    update: { status },
  });
  revalidatePath("/dashboard");

  if (status === "PENDING") {
    return { message: "Request sent! You'll get access as soon as the team approves it." };
  }
  redirect(`/learn/${program.slug}`);
}

/** Returns the enrollment if the user may open this program's content. */
async function activeEnrollment(userId: string, programId: string) {
  const e = await db.enrollment.findUnique({ where: { userId_programId: { userId, programId } } });
  return e && (e.status === "ACTIVE" || e.status === "COMPLETED") ? e : null;
}

export async function toggleLessonComplete(formData: FormData) {
  const user = await requireUser();
  const lessonId = String(formData.get("lessonId") ?? "");
  const lesson = await db.lesson.findUnique({
    where: { id: lessonId },
    include: { module: { include: { program: { select: { id: true, slug: true } } } } },
  });
  if (!lesson) return;
  const program = lesson.module.program;
  if (!(await activeEnrollment(user.id, program.id))) return;

  const done = await db.lessonProgress.findUnique({
    where: { userId_lessonId: { userId: user.id, lessonId } },
  });
  if (done) {
    await db.lessonProgress.delete({ where: { id: done.id } });
  } else {
    await db.lessonProgress.create({ data: { userId: user.id, lessonId } });
    await syncCompletion(user.id, program.id);
  }

  revalidatePath(`/learn/${program.slug}`, "layout");
  const next = String(formData.get("next") ?? "");
  if (!done && next.startsWith(`/learn/${program.slug}`)) redirect(next);
}

export async function startAttempt(formData: FormData) {
  const user = await requireUser();
  const quizId = String(formData.get("quizId") ?? "");
  const quiz = await db.quiz.findUnique({
    where: { id: quizId },
    include: { program: { select: { id: true, slug: true } }, questions: { select: { id: true, order: true } } },
  });
  if (!quiz || !quiz.published || quiz.questions.length === 0) return;
  if (!(await activeEnrollment(user.id, quiz.programId))) return;

  const base = `/learn/${quiz.program.slug}/quiz/${quiz.id}`;

  // Resume an attempt that is still running.
  const open = await db.quizAttempt.findFirst({
    where: { quizId, userId: user.id, submittedAt: null },
    orderBy: { startedAt: "desc" },
  });
  if (open) {
    if (!open.deadline || open.deadline.getTime() + DEADLINE_GRACE_MS > Date.now()) {
      redirect(`${base}/attempt/${open.id}`);
    }
    await finalizeAttempt(open.id);
  }

  const used = await db.quizAttempt.count({ where: { quizId, userId: user.id } });
  if (quiz.maxAttempts > 0 && used >= quiz.maxAttempts) redirect(base);

  const ordered = [...quiz.questions].sort((a, b) => a.order - b.order).map((q) => q.id);
  const attempt = await db.quizAttempt.create({
    data: {
      quizId,
      userId: user.id,
      questionOrder: quiz.shuffle ? shuffle(ordered) : ordered,
      deadline: quiz.timeLimitMin ? new Date(Date.now() + quiz.timeLimitMin * 60_000) : null,
    },
  });
  redirect(`${base}/attempt/${attempt.id}`);
}

async function ownOpenAttempt(attemptId: string, userId: string) {
  const attempt = await db.quizAttempt.findUnique({ where: { id: attemptId } });
  if (!attempt || attempt.userId !== userId || attempt.submittedAt) return null;
  return attempt;
}

function withinTime(deadline: Date | null) {
  return !deadline || Date.now() <= deadline.getTime() + DEADLINE_GRACE_MS;
}

/** Autosave while the learner answers, so nothing is lost if the tab closes. */
export async function saveAnswers(attemptId: string, answers: unknown) {
  const user = await requireUser();
  const attempt = await ownOpenAttempt(attemptId, user.id);
  if (!attempt || !withinTime(attempt.deadline)) return { ok: false };
  await db.quizAttempt.update({ where: { id: attemptId }, data: { answers: parseAnswers(answers) } });
  return { ok: true };
}

export async function submitAttempt(attemptId: string, answers: unknown) {
  const user = await requireUser();
  const attempt = await ownOpenAttempt(attemptId, user.id);
  if (attempt) {
    // Answers sent after the deadline are ignored; the last autosave counts instead.
    if (withinTime(attempt.deadline)) {
      await db.quizAttempt.update({ where: { id: attemptId }, data: { answers: parseAnswers(answers) } });
    }
    await finalizeAttempt(attemptId);
  }
  const a = await db.quizAttempt.findUnique({
    where: { id: attemptId },
    include: { quiz: { include: { program: { select: { slug: true } } } } },
  });
  if (!a) redirect("/dashboard");
  revalidatePath(`/learn/${a.quiz.program.slug}`, "layout");
  revalidatePath("/dashboard");
  redirect(`/learn/${a.quiz.program.slug}/quiz/${a.quizId}/attempt/${a.id}`);
}

/**
 * Marks a coding challenge complete with the learner's passing solution.
 * Tests run in the learner's browser, so this trusts the client: fine for practice, not for exams.
 */
export async function completeCodeLesson(lessonId: string, code: string) {
  const user = await requireUser();
  const lesson = await db.lesson.findUnique({
    where: { id: lessonId },
    select: { type: true, module: { select: { program: { select: { id: true, slug: true } } } } },
  });
  if (!lesson || lesson.type !== "CODE") return { ok: false };
  const program = lesson.module.program;
  if (!(await activeEnrollment(user.id, program.id))) return { ok: false };
  const solution = String(code).slice(0, 50_000);
  await db.lessonProgress.upsert({
    where: { userId_lessonId: { userId: user.id, lessonId } },
    create: { userId: user.id, lessonId, code: solution },
    update: { code: solution },
  });
  await syncCompletion(user.id, program.id);
  revalidatePath(`/learn/${program.slug}`, "layout");
  revalidatePath("/dashboard");
  return { ok: true };
}
