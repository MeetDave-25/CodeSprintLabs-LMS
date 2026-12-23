import Link from "next/link";
import { Award, CalendarCheck, Code2, Crown, Flame, Footprints, Lock, Medal, Sparkles, Sunrise, Trophy } from "lucide-react";
import type { Badge } from "@/lib/engagement";
import { cn } from "@/lib/utils";

const BADGE_ICON: Record<string, typeof Award> = {
  "first-steps": Footprints, "quiz-whiz": Sparkles, "code-runner": Code2, present: CalendarCheck,
  warm: Sunrise, "on-fire": Flame, podium: Medal, champion: Crown, finisher: Trophy,
};

type Engagement = { xp: number; level: number; into: number; next: number; streak: { current: number; longest: number; activeToday: boolean }; badges: Badge[] };

/** Right-rail card: level, XP bar, streak and rank. */
export function ProgressPanel({ e, rank }: { e: Engagement; rank: { rank: number; of: number } | null }) {
  const pct = Math.round((e.into / e.next) * 100);
  return (
    <section className="card overflow-hidden">
      <div className="surface-dark p-5 text-[#f5f4ef]">
        <div className="flex items-start justify-between">
          <div>
            <p className="font-mono text-[10px] tracking-[0.16em] text-[#f5f4ef]/50 uppercase">Your level</p>
            <p className="mt-1 text-4xl leading-none font-bold tracking-[-0.04em] tabular-nums">{e.level}</p>
          </div>
          <div className="text-right">
            <p className="font-mono text-[10px] tracking-[0.16em] text-[#f5f4ef]/50 uppercase">Total XP</p>
            <p className="mt-1 text-xl font-bold tabular-nums text-lime">{e.xp}</p>
          </div>
        </div>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-lime" style={{ width: `${pct}%` }} /></div>
        <p className="mt-1.5 text-xs text-[#f5f4ef]/55">{e.next - e.into} XP to level {e.level + 1}</p>
      </div>
      <div className="grid grid-cols-2 divide-x divide-line">
        <div className="flex items-center gap-3 p-4">
          <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl", e.streak.current > 0 ? "bg-lime text-ink" : "bg-paper text-muted")}><Flame className="size-5" /></span>
          <div>
            <p className="text-lg leading-none font-bold tabular-nums">{e.streak.current} <span className="text-sm font-medium text-muted">{e.streak.current === 1 ? "day" : "days"}</span></p>
            <p className="mt-1 text-xs text-muted">{e.streak.activeToday ? "Done today" : e.streak.current > 0 ? "Learn today!" : "Start a streak"}</p>
          </div>
        </div>
        <Link href="/leaderboard" className="flex items-center gap-3 p-4 transition hover:bg-paper">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-paper text-ink"><Trophy className="size-5" /></span>
          <div>
            <p className="text-lg leading-none font-bold tabular-nums">{rank ? `#${rank.rank}` : "–"}</p>
            <p className="mt-1 text-xs text-muted">{rank ? `of ${rank.of} this month` : "Not ranked yet"}</p>
          </div>
        </Link>
      </div>
    </section>
  );
}

/** Right-rail card: badge grid with the next one to aim for. */
export function BadgesPanel({ badges }: { badges: Badge[] }) {
  const earned = badges.filter((b) => b.earned).length;
  const next = badges.find((b) => !b.earned);
  return (
    <section className="card">
      <div className="panel-title"><span>Badges</span><span className="font-mono text-xs font-normal text-muted">{earned}/{badges.length}</span></div>
      <div className="p-4">
        <ul className="grid grid-cols-5 gap-2">
          {badges.map((b) => {
            const Icon = b.earned ? BADGE_ICON[b.id] ?? Award : Lock;
            return (
              <li key={b.id} title={`${b.label}: ${b.description}${b.earned ? "" : " (locked)"}`}
                className={cn("grid aspect-square place-items-center rounded-xl", b.earned ? "bg-lime text-ink" : "border border-dashed border-black/20 text-black/25")}>
                <Icon className="size-[18px]" />
                <span className="sr-only">{b.label}{b.earned ? "" : " (locked)"}</span>
              </li>
            );
          })}
        </ul>
        <p className="mt-3 text-xs text-muted">
          {next ? <>Next: <span className="font-medium text-ink">{next.label}</span>. {next.description}</> : "You've unlocked every badge. Legend."}
        </p>
      </div>
    </section>
  );
}

export function LeaderboardTable({ rows, me, compact }: { rows: { rank: number; xp: number; user: { id: string; name: string; institution: string | null } }[]; me?: string; compact?: boolean }) {
  if (rows.length === 0) return <p className="px-5 py-5 text-sm text-muted">No activity in this period yet. Finish a lesson to get on the board!</p>;
  return (
    <ol className="divide-y divide-line">
      {rows.map((r) => (
        <li key={r.user.id} className={cn("flex items-center", compact ? "gap-3 px-5 py-2.5 text-sm" : "gap-4 px-5 py-3", r.user.id === me && "bg-lime-soft")}>
          <span className={cn("grid size-8 shrink-0 place-items-center rounded-full font-mono text-sm font-bold",
            r.rank === 1 ? "bg-lime text-ink" : r.rank <= 3 ? "bg-ink text-lime" : "text-muted")}>{r.rank}</span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium">{r.user.name}{r.user.id === me && <span className="text-muted"> (you)</span>}</p>
            {r.user.institution && <p className="truncate text-xs text-muted">{r.user.institution}</p>}
          </div>
          <span className="font-mono text-sm font-semibold tabular-nums">{r.xp} XP</span>
        </li>
      ))}
    </ol>
  );
}
