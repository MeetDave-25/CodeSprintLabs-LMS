"use server";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getUser, requireProgramAccess, requireUser } from "@/lib/auth";
import { isCorrect, shuffle } from "@/lib/quiz";
import { ANSWER_GRACE_MS, loadGame, newPin, points } from "@/lib/live";

/** Staff starts a live game from one of their quizzes, then lands on the projector screen. */
export async function hostLiveGame(fd: FormData) {
  const quizId = String(fd.get("quizId") ?? "");
  const seconds = Math.min(120, Math.max(5, parseInt(String(fd.get("seconds") ?? "20"), 10) || 20));
  const quiz = await db.quiz.findUnique({
    where: { id: quizId },
    select: { programId: true, shuffle: true, questions: { orderBy: { order: "asc" }, select: { id: true } } },
  });
  if (!quiz) redirect("/admin");
  const { user } = await requireProgramAccess(quiz.programId);
  if (quiz.questions.length === 0) redirect(`/admin/programs/${quiz.programId}/quizzes/${quizId}`);

  const ids = quiz.questions.map((q) => q.id);
  const game = await db.liveGame.create({
    data: {
      pin: await newPin(),
      quizId,
      hostId: user.id,
      secondsPerQuestion: seconds,
      questionIds: quiz.shuffle ? shuffle(ids) : ids,
    },
  });
  redirect(`/present/live/${game.id}`);
}

async function hostGame(gameId: string) {
  const user = await requireUser();
  const game = await db.liveGame.findUnique({
    where: { id: gameId },
    include: { quiz: { select: { program: { select: { instructorId: true } } } } },
  });
  if (!game) throw new Error("Game not found");
  const allowed = user.role === "ADMIN" || game.hostId === user.id || game.quiz.program.instructorId === user.id;
  if (!allowed) throw new Error("Not allowed");
  return game;
}

export type LiveControl = "start" | "reveal" | "next" | "end";

/** Host advances the game. Each step is a conditional update, so a double click can't skip a question. */
export async function liveControl(gameId: string, action: LiveControl) {
  const game = await hostGame(gameId);
  const total = Array.isArray(game.questionIds) ? game.questionIds.length : 0;
  const now = new Date();

  if (action === "start" && game.status === "LOBBY") {
    await db.liveGame.updateMany({
      where: { id: game.id, status: "LOBBY" },
      data: { status: "QUESTION", current: 0, questionStartedAt: now },
    });
  } else if (action === "reveal" && game.status === "QUESTION") {
    await db.liveGame.updateMany({ where: { id: game.id, status: "QUESTION", current: game.current }, data: { status: "REVEAL" } });
  } else if (action === "next" && game.status === "REVEAL") {
    const last = game.current + 1 >= total;
    await db.liveGame.updateMany({
      where: { id: game.id, status: "REVEAL", current: game.current },
      data: last
        ? { status: "ENDED", endedAt: now }
        : { status: "QUESTION", current: game.current + 1, questionStartedAt: now },
    });
  } else if (action === "end" && game.status !== "ENDED") {
    await db.liveGame.update({ where: { id: game.id }, data: { status: "ENDED", endedAt: now } });
  }
}

export type JoinState = { error?: string } | undefined;

export async function goToGame(_: JoinState, fd: FormData): Promise<JoinState> {
  const pin = String(fd.get("pin") ?? "").replace(/\D/g, "");
  if (pin.length !== 6) return { error: "Enter the 6-digit PIN shown on the screen." };
  const game = await db.liveGame.findUnique({ where: { pin }, select: { status: true } });
  if (!game) return { error: "No game with that PIN. Check the screen and try again." };
  if (game.status === "ENDED") return { error: "That game has already ended." };
  redirect(`/play/${pin}`);
}

export async function joinLive(_: JoinState, fd: FormData): Promise<JoinState> {
  const user = await getUser();
  if (!user) return { error: "Please sign in again." };
  const pin = String(fd.get("pin") ?? "");
  const nickname = String(fd.get("nickname") ?? "").trim().slice(0, 24) || user.name.split(" ")[0];
  const game = await db.liveGame.findUnique({ where: { pin }, select: { id: true, status: true } });
  if (!game || game.status === "ENDED") return { error: "This game is no longer running." };
  await db.livePlayer.upsert({
    where: { gameId_userId: { gameId: game.id, userId: user.id } },
    create: { gameId: game.id, userId: user.id, nickname },
    update: { nickname },
  });
  return undefined;
}

export type AnswerResult = { ok: boolean; error?: string };

export async function answerLive(pin: string, questionId: string, optionIds: string[]): Promise<AnswerResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Signed out" };
  const game = await loadGame({ pin });
  if (!game || game.status !== "QUESTION" || !game.questionStartedAt) return { ok: false, error: "Question closed" };
  const q = game.questions[game.current];
  if (!q || q.id !== questionId) return { ok: false, error: "Question changed" };

  const elapsed = Date.now() - game.questionStartedAt.getTime();
  if (elapsed > game.secondsPerQuestion * 1000 + ANSWER_GRACE_MS) return { ok: false, error: "Time's up" };

  const player = await db.livePlayer.findUnique({ where: { gameId_userId: { gameId: game.id, userId: user.id } } });
  if (!player) return { ok: false, error: "Join the game first" };

  const picked = [...new Set(optionIds.filter((id) => q.options.some((o) => o.id === id)))].slice(0, 10);
  const correct = isCorrect(q, picked);
  const pts = points(correct, elapsed, game.secondsPerQuestion);
  try {
    await db.$transaction([
      db.liveAnswer.create({ data: { playerId: player.id, questionId, optionIds: picked, correct, points: pts } }),
      db.livePlayer.update({ where: { id: player.id }, data: { score: { increment: pts } } }),
    ]);
  } catch (e) {
    if ((e as { code?: string }).code === "P2002") return { ok: false, error: "Already answered" };
    throw e;
  }
  return { ok: true };
}
