import Link from "next/link";
import type { Metadata } from "next";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { leaderboard, XP } from "@/lib/engagement";
import { LeaderboardTable } from "@/components/engagement";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Leaderboard" };

const PERIODS = [{ v: "7", l: "This week" }, { v: "30", l: "This month" }, { v: "365", l: "This year" }];

export default async function LeaderboardPage(props: PageProps<"/leaderboard">) {
  const user = await requireUser();
  const sp = await props.searchParams;
  const days = PERIODS.some((p) => p.v === sp.days) ? Number(sp.days) : 30;
  const scope = sp.scope === "college" && user.collegeId ? "college" : sp.scope === "program" && typeof sp.program === "string" ? "program" : "all";

  const enrolled = await db.enrollment.findMany({
    where: { userId: user.id, status: { in: ["ACTIVE", "COMPLETED"] } },
    select: { program: { select: { id: true, title: true } } },
  });
  const programId = scope === "program" ? String(sp.program) : undefined;
  const board = await leaderboard({ days, take: 25, collegeId: scope === "college" ? user.collegeId : undefined, programId });
  const me = board.rankOf(user.id);
  const link = (o: Record<string, string>) => `?${new URLSearchParams({ days: String(days), scope, ...(programId && { program: programId }), ...o }).toString()}`;

  return (
    <div className="app-page">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Leaderboard</p>
          <h1 className="mt-3 text-4xl font-bold tracking-[-0.04em] sm:text-5xl">Who&apos;s <span className="hl">on top.</span></h1>
        </div>
        {me && <p className="rounded-full bg-ink px-4 py-2 text-sm font-semibold text-[#f5f4ef]">You&apos;re <span className="text-lime">#{me.rank}</span> of {me.of} · {me.xp} XP</p>}
      </div>

      <div className="mb-5 flex flex-wrap gap-2">
        {PERIODS.map((p) => (
          <Link key={p.v} href={link({ days: p.v })} className={cn("btn btn-sm", String(days) === p.v ? "bg-ink text-[#f5f4ef]" : "border border-black/15 bg-card")}>{p.l}</Link>
        ))}
        <span className="mx-1 w-px self-stretch bg-black/15" />
        <Link href={link({ scope: "all", program: "" })} className={cn("btn btn-sm", scope === "all" ? "bg-ink text-[#f5f4ef]" : "border border-black/15 bg-card")}>Everyone</Link>
        {user.collegeId && <Link href={link({ scope: "college", program: "" })} className={cn("btn btn-sm", scope === "college" ? "bg-ink text-[#f5f4ef]" : "border border-black/15 bg-card")}>My college</Link>}
        {enrolled.map((e) => (
          <Link key={e.program.id} href={link({ scope: "program", program: e.program.id })}
            className={cn("btn btn-sm max-w-60 truncate", programId === e.program.id ? "bg-ink text-[#f5f4ef]" : "border border-black/15 bg-card")}>{e.program.title}</Link>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <section className="card overflow-hidden"><LeaderboardTable rows={board.rows} me={user.id} /></section>
        <aside className="card self-start p-5 text-sm">
          <h2 className="font-semibold">How to earn XP</h2>
          <ul className="mt-3 space-y-2 text-ink-soft">
            <li className="flex justify-between"><span>Finish a lesson</span><b className="font-mono text-ink">+{XP.lesson}</b></li>
            <li className="flex justify-between"><span>Pass a coding challenge</span><b className="font-mono text-ink">+{XP.code}</b></li>
            <li className="flex justify-between"><span>Pass a quiz</span><b className="font-mono text-ink">+{XP.quizPass}–{XP.quizPass + 50}</b></li>
            <li className="flex justify-between"><span>Attend a live session</span><b className="font-mono text-ink">+{XP.attendance}</b></li>
            <li className="flex justify-between"><span>Live quiz points</span><b className="font-mono text-ink">1 per 100</b></li>
            <li className="flex justify-between"><span>Earn a certificate</span><b className="font-mono text-ink">+{XP.certificate}</b></li>
          </ul>
        </aside>
      </div>
    </div>
  );
}
