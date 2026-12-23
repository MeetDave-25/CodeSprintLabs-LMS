"use client";
import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { ArrowLeft, ArrowRight, Check, Crown, Eye, Play, Square, Users } from "lucide-react";
import { QR, letter, useCountdown, useOrigin, usePoll } from "@/components/live-kit";
import { LogoMark } from "@/components/logo";
import { liveControl, type LiveControl } from "@/app/actions/live";
import { cn } from "@/lib/utils";

/** Answer tiles tuned for the dark projector (the paper-side ink tile would vanish here). */
const HOST_OPTION_STYLES = [
  "bg-lime text-ink",
  "bg-[#f5f4ef] text-ink",
  "bg-cyan text-ink",
  "bg-[#ffd166] text-ink",
  "bg-[#ffb4a2] text-ink",
  "bg-white/10 text-[#f5f4ef] ring-1 ring-white/25",
];

type HostState = {
  pin: string; title: string; status: "LOBBY" | "QUESTION" | "REVEAL" | "ENDED";
  current: number; total: number; seconds: number; msLeft: number;
  playerCount: number; players: { id: string; nickname: string }[];
  answered: number; correctCount: number | null;
  question: null | { id: string; text: string; type: string; explanation: string | null;
    options: { id: string; text: string; isCorrect?: boolean; count?: number }[] };
  leaderboard: { id: string; nickname: string; score: number }[];
};

export function HostScreen({ gameId, backHref }: { gameId: string; backHref: string }) {
  const { data, refresh } = usePoll<HostState>(`/api/live/host/${gameId}`, 1000);
  const origin = useOrigin();
  const [pending, start] = useTransition();
  const [revealedFor, setRevealedFor] = useState<string | null>(null);
  const autoRevealed = useRef<string | null>(null);

  const qKey = data ? `${data.current}` : "";
  const left = useCountdown(data?.status === "QUESTION" ? data.msLeft : 0, qKey);

  const act = (a: LiveControl) => start(async () => { await liveControl(gameId, a); refresh(); });

  // Auto-reveal when time runs out or everybody has answered.
  const allIn = !!data && data.status === "QUESTION" && data.playerCount > 0 && data.answered >= data.playerCount;
  const timeUp = !!data && data.status === "QUESTION" && left <= 0 && data.msLeft <= 0;
  useEffect(() => {
    if (!data || data.status !== "QUESTION" || !(allIn || timeUp)) return;
    if (autoRevealed.current === qKey) return;
    autoRevealed.current = qKey;
    liveControl(gameId, "reveal").then(() => { setRevealedFor(qKey); refresh(); });
  }, [allIn, timeUp, data, qKey, gameId, refresh]);

  if (!data) return <main className="surface-dark grid min-h-screen flex-1 place-items-center"><p className="font-mono text-sm text-[#f5f4ef]/50 uppercase">Loading game…</p></main>;

  const joinUrl = origin ? `${origin}/play/${data.pin}` : "";

  return (
    <main className="surface-dark flex min-h-screen flex-1 flex-col p-5 sm:p-8">
      <header className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link href={backHref} className="flex items-center gap-2 text-sm text-[#f5f4ef]/60 hover:text-lime"><ArrowLeft className="size-4" />Exit</Link>
          <p className="flex items-center gap-2 text-sm font-bold"><LogoMark inverted />{data.title}</p>
        </div>
        <div className="flex items-center gap-3 font-mono text-xs tracking-wider text-[#f5f4ef]/60 uppercase">
          {data.status !== "LOBBY" && <span className="rounded-full border border-white/15 px-3 py-1.5">PIN {data.pin}</span>}
          <span className="flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-1.5"><Users className="size-3.5" />{data.playerCount}</span>
          {data.status !== "ENDED" && (
            <button onClick={() => { if (confirm("End the game now?")) act("end"); }} className="btn-glass btn-sm"><Square className="size-3" />End</button>
          )}
        </div>
      </header>

      {/* ── Lobby ── */}
      {data.status === "LOBBY" && (
        <div className="grid flex-1 items-center gap-10 py-8 lg:grid-cols-[1fr_auto]">
          <div>
            <p className="font-mono text-sm tracking-[0.16em] text-[#f5f4ef]/50 uppercase">Join on your phone · {origin.replace(/^https?:\/\//, "")}/play</p>
            <p className="mt-4 text-[clamp(4rem,14vw,11rem)] leading-none font-bold tracking-[-0.05em] tabular-nums text-lime">{data.pin.slice(0, 3)} {data.pin.slice(3)}</p>
            <p className="mt-4 text-2xl">Live quiz · <span className="serif-italic">{data.total} questions, {data.seconds}s each</span></p>
            <ul className="mt-8 flex max-h-56 flex-wrap gap-2 overflow-hidden">
              {data.players.map((p) => <li key={p.id} className="animate-fade-up rounded-full bg-[#f5f4ef] px-4 py-1.5 text-sm font-semibold text-ink">{p.nickname}</li>)}
              {data.players.length === 0 && <li className="text-[#f5f4ef]/50">Waiting for players…</li>}
            </ul>
            <button onClick={() => act("start")} disabled={pending || data.total === 0} className="btn-accent btn-lg mt-10">
              <Play className="size-4" />Start game ({data.playerCount} {data.playerCount === 1 ? "player" : "players"})
            </button>
          </div>
          <div className="grid size-[min(70vw,360px)] place-items-center rounded-[28px] bg-card p-4">
            {joinUrl && <QR value={joinUrl} className="size-full [&_svg]:size-full" />}
          </div>
        </div>
      )}

      {/* ── Question / Reveal ── */}
      {(data.status === "QUESTION" || data.status === "REVEAL") && data.question && (
        <div className="flex flex-1 flex-col gap-6 py-6">
          <div className="flex items-center justify-between gap-6">
            <p className="font-mono text-sm tracking-[0.16em] text-[#f5f4ef]/50 uppercase">Question {data.current + 1} / {data.total}{data.question.type === "MULTIPLE" && " · pick all that apply"}</p>
            {data.status === "QUESTION" ? (
              <p className="font-mono text-sm tracking-wider text-[#f5f4ef]/60 uppercase">{data.answered}/{data.playerCount} answered</p>
            ) : (
              <p className="font-mono text-sm tracking-wider text-lime uppercase">{data.correctCount}/{data.answered} correct</p>
            )}
          </div>
          <div className="flex items-start gap-6">
            <h1 className="flex-1 text-[clamp(1.75rem,4vw,3.5rem)] leading-[1.08] font-bold tracking-[-0.035em]">{data.question.text}</h1>
            {data.status === "QUESTION" && (
              <div className={cn("grid size-24 shrink-0 place-items-center rounded-full border-4 text-4xl font-bold tabular-nums", left < 5000 ? "border-[#ff6b5a] text-[#ff6b5a]" : "border-lime text-lime")}>
                {Math.ceil(left / 1000)}
              </div>
            )}
          </div>

          <div className="grid flex-1 content-start gap-3 sm:grid-cols-2">
            {data.question.options.map((o, i) => {
              const reveal = data.status === "REVEAL";
              const max = Math.max(1, ...data.question!.options.map((x) => x.count ?? 0));
              return (
                <div key={o.id} className={cn("relative flex min-h-24 items-center gap-4 overflow-hidden rounded-2xl p-5 text-xl font-semibold transition",
                  !reveal ? HOST_OPTION_STYLES[i % HOST_OPTION_STYLES.length]
                    : o.isCorrect ? "bg-lime text-ink ring-4 ring-lime/30" : "bg-white/[0.04] text-[#f5f4ef]/40 ring-1 ring-white/10")}>
                  {reveal && <span className={cn("absolute inset-y-0 left-0", o.isCorrect ? "bg-black/10" : "bg-white/[0.06]")} style={{ width: `${((o.count ?? 0) / max) * 100}%` }} />}
                  <span className="relative grid size-10 shrink-0 place-items-center rounded-full bg-black/10 font-mono">{reveal && o.isCorrect ? <Check className="size-5" strokeWidth={3} /> : letter(i)}</span>
                  <span className="relative flex-1">{o.text}</span>
                  {reveal && <span className="relative font-mono text-2xl tabular-nums">{o.count}</span>}
                </div>
              );
            })}
          </div>

          {data.status === "REVEAL" && (
            <div className="grid gap-4 lg:grid-cols-[1fr_380px]">
              <div>
                {data.question.explanation && <p className="rounded-2xl border border-white/15 p-4 text-lg text-[#f5f4ef]/80"><span className="mr-2 font-mono text-xs tracking-wider text-lime uppercase">Why</span>{data.question.explanation}</p>}
              </div>
              <Leaderboard rows={data.leaderboard} />
            </div>
          )}

          <div className="flex justify-end">
            {data.status === "QUESTION" ? (
              <button onClick={() => act("reveal")} disabled={pending || revealedFor === qKey} className="btn-glass btn-lg"><Eye className="size-4" />Reveal answer</button>
            ) : (
              <button onClick={() => act("next")} disabled={pending} className="btn-accent btn-lg">
                {data.current + 1 >= data.total ? <>Final results <Crown className="size-4" /></> : <>Next question <ArrowRight className="size-4" /></>}
              </button>
            )}
          </div>
        </div>
      )}

      {/* ── Final podium ── */}
      {data.status === "ENDED" && (
        <div className="flex flex-1 flex-col items-center justify-center gap-10 py-8">
          <h1 className="text-center text-5xl font-bold tracking-[-0.04em] sm:text-7xl">And the <span className="hl">winner</span> is…</h1>
          <div className="flex items-end justify-center gap-3 sm:gap-6">
            {[1, 0, 2].map((rank) => {
              const p = data.leaderboard[rank];
              if (!p) return <div key={rank} className="w-28 sm:w-44" />;
              const h = rank === 0 ? "h-56" : rank === 1 ? "h-40" : "h-28";
              return (
                <div key={p.id} className="flex w-28 flex-col items-center gap-2 sm:w-44">
                  {rank === 0 && <Crown className="size-10 text-lime" />}
                  <p className="max-w-full truncate text-lg font-bold sm:text-2xl">{p.nickname}</p>
                  <p className="font-mono text-sm text-[#f5f4ef]/60 tabular-nums">{p.score}</p>
                  <div className={cn("grid w-full place-items-center rounded-t-2xl text-4xl font-bold", h, rank === 0 ? "bg-lime text-ink" : "bg-[#f5f4ef] text-ink")}>{rank + 1}</div>
                </div>
              );
            })}
          </div>
          {data.leaderboard.length > 3 && (
            <ol start={4} className="w-full max-w-md space-y-1.5">
              {data.leaderboard.slice(3).map((p, i) => (
                <li key={p.id} className="flex justify-between rounded-xl border border-white/10 px-4 py-2"><span><span className="mr-3 font-mono text-[#f5f4ef]/50">{i + 4}</span>{p.nickname}</span><span className="font-mono tabular-nums">{p.score}</span></li>
              ))}
            </ol>
          )}
          <Link href={backHref} className="btn-glass">Back to quiz</Link>
        </div>
      )}
    </main>
  );
}

function Leaderboard({ rows }: { rows: { id: string; nickname: string; score: number }[] }) {
  return (
    <div className="rounded-2xl bg-[#f5f4ef] p-4 text-ink">
      <p className="mb-2 font-mono text-[11px] tracking-[0.16em] text-muted uppercase">Leaderboard</p>
      <ol className="space-y-1">
        {rows.map((p, i) => (
          <li key={p.id} className={cn("flex items-center justify-between rounded-lg px-3 py-1.5", i === 0 && "bg-lime")}>
            <span className="truncate font-semibold"><span className="mr-3 font-mono text-muted">{i + 1}</span>{p.nickname}</span>
            <span className="font-mono tabular-nums">{p.score}</span>
          </li>
        ))}
        {rows.length === 0 && <li className="text-sm text-muted">No points yet.</li>}
      </ol>
    </div>
  );
}
