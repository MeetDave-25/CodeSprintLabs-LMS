import "server-only";
import { cache } from "react";
import { db } from "@/lib/db";

/**
 * Engagement is derived from activity the LMS already records (no extra tables):
 * lessons, coding challenges, quizzes, attendance, live games and certificates.
 */
export const XP = {
  lesson: 10,
  code: 30,
  quizPass: 50, // + half the best score
  attendance: 20,
  livePer100: 1, // 1 XP per 100 live-game points
  certificate: 200,
} as const;

export const LEVEL_SIZE = 250;
export function level(xp: number) {
  const lvl = Math.floor(xp / LEVEL_SIZE) + 1;
  return { level: lvl, into: xp % LEVEL_SIZE, next: LEVEL_SIZE };
}

/** Day key in India time, so a streak doesn't break at 5:30am IST (UTC midnight). */
const dayKey = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(d);

function streaks(days: Set<string>, now = new Date()) {
  const sorted = [...days].sort();
  let longest = 0, run = 0, prev: string | null = null;
  for (const d of sorted) {
    run = prev && (Date.parse(d) - Date.parse(prev)) === 86_400_000 ? run + 1 : 1;
    longest = Math.max(longest, run);
    prev = d;
  }
  // current streak: counts back from today, or from yesterday if nothing yet today
  let current = 0;
  const cursor = new Date(Date.parse(dayKey(now)));
  if (!days.has(dayKey(now))) cursor.setUTCDate(cursor.getUTCDate() - 1);
  while (days.has(cursor.toISOString().slice(0, 10))) {
    current++;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return { current, longest, activeToday: days.has(dayKey(now)) };
}

export type Badge = { id: string; label: string; description: string; earned: boolean };

/** Cached per request: the sidebar, top bar and pages share one result. */
export const userEngagement = cache(async (userId: string) => {
  const [lessons, attempts, attendance, live, certificates] = await Promise.all([
    db.lessonProgress.findMany({ where: { userId }, select: { completedAt: true, lesson: { select: { type: true } } } }),
    db.quizAttempt.findMany({ where: { userId, submittedAt: { not: null } }, select: { quizId: true, percent: true, passed: true, submittedAt: true } }),
    db.attendance.findMany({ where: { userId }, select: { markedAt: true } }),
    db.livePlayer.findMany({ where: { userId }, select: { score: true, joinedAt: true, gameId: true, game: { select: { status: true } } } }),
    db.certificate.findMany({ where: { userId }, select: { issuedAt: true } }),
  ]);

  const best = new Map<string, { percent: number; passed: boolean }>();
  for (const a of attempts) {
    const b = best.get(a.quizId);
    best.set(a.quizId, { percent: Math.max(b?.percent ?? 0, a.percent), passed: (b?.passed ?? false) || a.passed });
  }
  const codeDone = lessons.filter((l) => l.lesson.type === "CODE").length;
  const quizXp = [...best.values()].filter((b) => b.passed).reduce((n, b) => n + XP.quizPass + Math.floor(b.percent / 2), 0);
  const liveXp = live.reduce((n, p) => n + Math.floor(p.score / 100) * XP.livePer100, 0);
  const xp = (lessons.length - codeDone) * XP.lesson + codeDone * XP.code + quizXp + attendance.length * XP.attendance + liveXp + certificates.length * XP.certificate;

  const days = new Set<string>([
    ...lessons.map((l) => dayKey(l.completedAt)),
    ...attempts.map((a) => dayKey(a.submittedAt!)),
    ...attendance.map((a) => dayKey(a.markedAt)),
    ...live.map((p) => dayKey(p.joinedAt)),
  ]);
  const streak = streaks(days);

  // live podium finishes (only finished games count)
  const endedGames = live.filter((p) => p.game.status === "ENDED");
  let podiums = 0, wins = 0;
  if (endedGames.length) {
    const ranks = await Promise.all(endedGames.map((p) => db.livePlayer.count({ where: { gameId: p.gameId, score: { gt: p.score } } })));
    podiums = ranks.filter((r) => r < 3).length;
    wins = ranks.filter((r) => r === 0).length;
  }

  const badges: Badge[] = [
    { id: "first-steps", label: "First steps", description: "Complete your first lesson", earned: lessons.length > 0 },
    { id: "quiz-whiz", label: "Quiz whiz", description: "Score 100% on a quiz", earned: [...best.values()].some((b) => b.percent === 100) },
    { id: "code-runner", label: "Code runner", description: "Pass a coding challenge", earned: codeDone > 0 },
    { id: "present", label: "Always there", description: "Check in to 5 live sessions", earned: attendance.length >= 5 },
    { id: "warm", label: "Warming up", description: "Learn 3 days in a row", earned: streak.longest >= 3 },
    { id: "on-fire", label: "On fire", description: "Learn 7 days in a row", earned: streak.longest >= 7 },
    { id: "podium", label: "Podium", description: "Finish top 3 in a live quiz", earned: podiums > 0 },
    { id: "champion", label: "Champion", description: "Win a live quiz", earned: wins > 0 },
    { id: "finisher", label: "Finisher", description: "Earn a certificate", earned: certificates.length > 0 },
  ];

  return { xp, ...level(xp), streak, badges };
});

/** XP earned in the last `days` days, ranked. Optionally limited to one college or one program. */
export async function leaderboard({ days = 30, collegeId, programId, take = 10 }: { days?: number; collegeId?: string | null; programId?: string; take?: number }) {
  const since = new Date(Date.now() - days * 86_400_000);
  const userWhere = collegeId ? { user: { collegeId } } : {};
  const [lessons, attempts, attendance, live] = await Promise.all([
    db.lessonProgress.findMany({
      where: { completedAt: { gte: since }, ...userWhere, ...(programId && { lesson: { module: { programId } } }) },
      select: { userId: true, lesson: { select: { type: true } } },
    }),
    db.quizAttempt.findMany({
      where: { submittedAt: { gte: since }, passed: true, ...userWhere, ...(programId && { quiz: { programId } }) },
      select: { userId: true, quizId: true, percent: true },
    }),
    db.attendance.findMany({
      where: { markedAt: { gte: since }, ...userWhere, ...(programId && { session: { programId } }) },
      select: { userId: true },
    }),
    db.livePlayer.findMany({
      where: { joinedAt: { gte: since }, ...userWhere, ...(programId && { game: { quiz: { programId } } }) },
      select: { userId: true, score: true },
    }),
  ]);

  const xp = new Map<string, number>();
  const add = (u: string, n: number) => xp.set(u, (xp.get(u) ?? 0) + n);
  for (const l of lessons) add(l.userId, l.lesson.type === "CODE" ? XP.code : XP.lesson);
  const bestQuiz = new Map<string, number>();
  for (const a of attempts) { const k = `${a.userId}:${a.quizId}`; bestQuiz.set(k, Math.max(bestQuiz.get(k) ?? 0, a.percent)); }
  for (const [k, pct] of bestQuiz) add(k.split(":")[0], XP.quizPass + Math.floor(pct / 2));
  for (const a of attendance) add(a.userId, XP.attendance);
  for (const p of live) add(p.userId, Math.floor(p.score / 100) * XP.livePer100);

  const ranked = [...xp.entries()].filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);
  const top = ranked.slice(0, take);
  const users = await db.user.findMany({
    where: { id: { in: top.map(([id]) => id) } },
    select: { id: true, name: true, institution: true },
  });
  const byId = new Map(users.map((u) => [u.id, u]));
  return {
    rows: top.map(([id, n], i) => ({ rank: i + 1, xp: n, user: byId.get(id)! })).filter((r) => r.user),
    rankOf: (userId: string) => { const i = ranked.findIndex(([id]) => id === userId); return i === -1 ? null : { rank: i + 1, xp: ranked[i][1], of: ranked.length }; },
  };
}
