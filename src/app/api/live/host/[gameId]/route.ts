import { db } from "@/lib/db";
import { getUser } from "@/lib/auth";
import { leaderboard, loadGame, msLeft, parseIds } from "@/lib/live";

/** Projector-screen state, polled about once a second by the host. */
export async function GET(_req: Request, ctx: RouteContext<"/api/live/host/[gameId]">) {
  const { gameId } = await ctx.params;
  const user = await getUser();
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });

  const game = await loadGame({ id: gameId });
  if (!game) return Response.json({ error: "not found" }, { status: 404 });
  const program = await db.program.findUnique({ where: { id: game.quiz.programId }, select: { instructorId: true } });
  if (!(user.role === "ADMIN" || game.hostId === user.id || program?.instructorId === user.id)) {
    return Response.json({ error: "forbidden" }, { status: 403 });
  }

  const q = game.status === "QUESTION" || game.status === "REVEAL" ? game.questions[game.current] : undefined;
  const [playerCount, players, answers, top] = await Promise.all([
    db.livePlayer.count({ where: { gameId } }),
    game.status === "LOBBY"
      ? db.livePlayer.findMany({ where: { gameId }, orderBy: { joinedAt: "desc" }, take: 60, select: { id: true, nickname: true } })
      : Promise.resolve([]),
    q ? db.liveAnswer.findMany({ where: { questionId: q.id, player: { gameId } }, select: { optionIds: true, correct: true } }) : Promise.resolve([]),
    game.status === "REVEAL" || game.status === "ENDED" ? leaderboard(gameId, game.status === "ENDED" ? 10 : 5) : Promise.resolve([]),
  ]);

  const reveal = game.status === "REVEAL";
  const counts: Record<string, number> = {};
  if (reveal) for (const a of answers) for (const id of parseIds(a.optionIds)) counts[id] = (counts[id] ?? 0) + 1;

  return Response.json({
    pin: game.pin,
    title: game.quiz.title,
    status: game.status,
    current: game.current,
    total: game.questions.length,
    seconds: game.secondsPerQuestion,
    msLeft: game.status === "QUESTION" ? msLeft(game.questionStartedAt, game.secondsPerQuestion) : 0,
    playerCount,
    players,
    answered: answers.length,
    correctCount: reveal ? answers.filter((a) => a.correct).length : null,
    question: q
      ? {
          id: q.id,
          text: q.text,
          type: q.type,
          options: q.options.map((o) => ({ id: o.id, text: o.text, isCorrect: reveal ? o.isCorrect : undefined, count: reveal ? counts[o.id] ?? 0 : undefined })),
          explanation: reveal ? q.explanation : null,
        }
      : null,
    leaderboard: top,
  });
}
