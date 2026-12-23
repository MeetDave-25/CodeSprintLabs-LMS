import "server-only";
import { db } from "@/lib/db";
import { grade, parseAnswers, DEADLINE_GRACE_MS } from "@/lib/quiz";
import { syncCompletion } from "@/lib/progress";

/** Grades and closes an attempt (also used for attempts whose timer ran out). */
export async function finalizeAttempt(attemptId: string) {
  const attempt = await db.quizAttempt.findUnique({
    where: { id: attemptId },
    include: {
      quiz: { include: { questions: { include: { options: { select: { id: true, isCorrect: true } } } } } },
    },
  });
  if (!attempt || attempt.submittedAt) return;
  const result = grade(attempt.quiz.questions, parseAnswers(attempt.answers), attempt.quiz.passPercent);
  await db.quizAttempt.update({
    where: { id: attemptId },
    data: { ...result, submittedAt: new Date() },
  });
  if (result.passed) await syncCompletion(attempt.userId, attempt.quiz.programId);
}

export function isExpired(deadline: Date | null) {
  return Boolean(deadline && deadline.getTime() + DEADLINE_GRACE_MS < Date.now());
}

export function msLeft(deadline: Date | null) {
  return deadline ? deadline.getTime() - Date.now() : null;
}

/** Grades attempts whose timer ran out while the learner was away. */
export async function closeExpiredAttempts(userId: string, quizId: string) {
  const expired = await db.quizAttempt.findMany({
    where: { quizId, userId, submittedAt: null, deadline: { lt: new Date(Date.now() - DEADLINE_GRACE_MS) } },
    select: { id: true },
  });
  for (const a of expired) await finalizeAttempt(a.id);
}
