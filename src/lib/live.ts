import "server-only";
import { randomInt } from "node:crypto";
import { db } from "@/lib/db";

/** Small grace so an answer sent as the timer hits zero still counts. */
export const ANSWER_GRACE_MS = 1_500;

export function parseIds(raw: unknown): string[] {
  return Array.isArray(raw) ? raw.filter((x): x is string => typeof x === "string") : [];
}

export async function newPin() {
  for (let i = 0; i < 20; i++) {
    const pin = String(randomInt(100000, 1000000));
    const taken = await db.liveGame.findUnique({ where: { pin }, select: { id: true } });
    if (!taken) return pin;
  }
  throw new Error("Could not allocate a game PIN");
}

/** Correct answers score 500–1000 depending on speed; wrong answers score 0. */
export function points(correct: boolean, elapsedMs: number, seconds: number) {
  if (!correct) return 0;
  const frac = Math.min(1, Math.max(0, elapsedMs / (seconds * 1000)));
  return Math.round(1000 - 500 * frac);
}

export function msLeft(startedAt: Date | null, seconds: number, now = Date.now()) {
  if (!startedAt) return 0;
  return Math.max(0, startedAt.getTime() + seconds * 1000 - now);
}

export type GameWithQuestions = NonNullable<Awaited<ReturnType<typeof loadGame>>>;

export async function loadGame(where: { id: string } | { pin: string }) {
  const game = await db.liveGame.findUnique({
    where: "id" in where ? { id: where.id } : { pin: where.pin },
    include: {
      quiz: {
        select: {
          title: true,
          programId: true,
          questions: { include: { options: { orderBy: { order: "asc" } } } },
        },
      },
    },
  });
  if (!game) return null;
  const ids = parseIds(game.questionIds);
  const byId = new Map(game.quiz.questions.map((q) => [q.id, q]));
  const questions = ids.map((id) => byId.get(id)).filter((q) => q !== undefined);
  return { ...game, questions };
}

export async function leaderboard(gameId: string, take = 5) {
  return db.livePlayer.findMany({
    where: { gameId },
    orderBy: [{ score: "desc" }, { joinedAt: "asc" }],
    take,
    select: { id: true, nickname: true, score: true },
  });
}
