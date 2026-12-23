import { db } from "@/lib/db";
import { getUser } from "@/lib/auth";
import { loadGame, msLeft } from "@/lib/live";

/** Player phone state, polled about once a second. Never includes which option is correct while a question is open. */
export async function GET(_req: Request, ctx: RouteContext<"/api/live/play/[pin]">) {
  const { pin } = await ctx.params;
  const user = await getUser();
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });

  const game = await loadGame({ pin });
  if (!game) return Response.json({ error: "not found" }, { status: 404 });

  const player = await db.livePlayer.findUnique({
    where: { gameId_userId: { gameId: game.id, userId: user.id } },
    select: { id: true, nickname: true, score: true },
  });
  const base = {
    title: game.quiz.title,
    status: game.status,
    current: game.current,
    total: game.questions.length,
    seconds: game.secondsPerQuestion,
    joined: !!player,
    nickname: player?.nickname ?? user.name.split(" ")[0],
    score: player?.score ?? 0,
  };
  if (!player) return Response.json(base);

  const q = game.status === "QUESTION" || game.status === "REVEAL" ? game.questions[game.current] : undefined;
  const answer = q
    ? await db.liveAnswer.findUnique({ where: { playerId_questionId: { playerId: player.id, questionId: q.id } }, select: { correct: true, points: true } })
    : null;

  let rank: number | null = null;
  let players = 0;
  if (game.status === "REVEAL" || game.status === "ENDED") {
    [rank, players] = await Promise.all([
      db.livePlayer.count({ where: { gameId: game.id, score: { gt: player.score } } }).then((n) => n + 1),
      db.livePlayer.count({ where: { gameId: game.id } }),
    ]);
  }

  return Response.json({
    ...base,
    msLeft: game.status === "QUESTION" ? msLeft(game.questionStartedAt, game.secondsPerQuestion) : 0,
    question:
      game.status === "QUESTION" && q
        ? { id: q.id, text: q.text, type: q.type, options: q.options.map((o) => ({ id: o.id, text: o.text })) }
        : null,
    answered: !!answer,
    result: game.status === "REVEAL" ? (answer ? { correct: answer.correct, points: answer.points } : { correct: false, points: 0, missed: true }) : null,
    rank,
    players,
  });
}
