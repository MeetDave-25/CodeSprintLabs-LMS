"use client";
import Link from "next/link";
import { useActionState, useState, useTransition } from "react";
import { Check, Crown, Hourglass, Loader2, X } from "lucide-react";
import { OPTION_STYLES, letter, useCountdown, usePoll } from "@/components/live-kit";
import { answerLive, joinLive } from "@/app/actions/live";
import { SubmitButton } from "@/components/submit-button";
import { FormError } from "@/components/ui";
import { cn } from "@/lib/utils";

type PlayState = {
  title: string; status: "LOBBY" | "QUESTION" | "REVEAL" | "ENDED";
  current: number; total: number; seconds: number; msLeft?: number;
  joined: boolean; nickname: string; score: number;
  question?: null | { id: string; text: string; type: string; options: { id: string; text: string }[] };
  answered?: boolean;
  result?: null | { correct: boolean; points: number; missed?: boolean };
  rank?: number | null; players?: number;
};

export function PlayerScreen({ pin, defaultNickname }: { pin: string; defaultNickname: string }) {
  const { data, error, refresh } = usePoll<PlayState>(`/api/live/play/${pin}`, 1200);
  const [joinState, join] = useActionState(async (prev: Awaited<ReturnType<typeof joinLive>>, fd: FormData) => {
    const r = await joinLive(prev, fd);
    refresh();
    return r;
  }, undefined);

  if (!data) {
    return <Shell><p className="m-auto font-mono text-sm text-muted uppercase">{error === "not found" ? "Game not found" : "Connecting…"}</p></Shell>;
  }

  if (!data.joined) {
    if (data.status === "ENDED") return <Shell><Center title="This game has ended." /></Shell>;
    return (
      <Shell title={data.title}>
        <form action={join} className="my-auto space-y-3">
          <input type="hidden" name="pin" value={pin} />
          <h1 className="text-4xl leading-[1.02] font-bold tracking-[-0.04em]">Pick a <span className="hl">nickname.</span></h1>
          <p className="text-ink-soft">This shows on the big screen leaderboard.</p>
          <input name="nickname" defaultValue={defaultNickname} maxLength={24} required className="input h-14 text-lg" aria-label="Nickname" />
          <FormError message={joinState?.error} />
          <SubmitButton className="btn-primary btn-lg w-full" pendingText="Joining…">I&apos;m in</SubmitButton>
        </form>
      </Shell>
    );
  }

  return (
    <Shell title={data.title} nickname={data.nickname} score={data.score}>
      {data.status === "LOBBY" && <Center title={<>You&apos;re <span className="hl">in!</span></>} body="Watch the big screen. The game starts soon." />}
      {data.status === "QUESTION" && data.question && !data.answered && (
        <QuestionPad key={data.question.id} pin={pin} q={data.question} msLeft={data.msLeft ?? 0} index={data.current} total={data.total} onDone={refresh} />
      )}
      {data.status === "QUESTION" && data.answered && (
        <Center icon={<Hourglass className="size-8" />} title="Answer locked in." body="Fast fingers. Waiting for everyone else…" />
      )}
      {data.status === "QUESTION" && !data.question && <Center title="Get ready…" />}
      {data.status === "REVEAL" && data.result && (
        <div className={cn("m-auto w-full rounded-[28px] p-8 text-center", data.result.correct ? "bg-lime text-ink" : "surface-dark")}>
          <span className={cn("mx-auto grid size-16 place-items-center rounded-full", data.result.correct ? "bg-ink text-lime" : "bg-[#ff6b5a] text-ink")}>
            {data.result.correct ? <Check className="size-8" strokeWidth={3} /> : <X className="size-8" strokeWidth={3} />}
          </span>
          <p className="mt-5 text-4xl font-bold tracking-[-0.04em]">{data.result.correct ? "Correct!" : data.result.missed ? "Too slow!" : "Not quite."}</p>
          <p className="mt-2 font-mono text-lg tabular-nums">+{data.result.points}</p>
          <p className="mt-6 font-mono text-xs tracking-[0.16em] uppercase opacity-60">You&apos;re #{data.rank} of {data.players}</p>
        </div>
      )}
      {data.status === "ENDED" && (
        <div className="m-auto w-full text-center">
          {data.rank === 1 && <Crown className="mx-auto size-12 text-ink" />}
          <p className="font-mono text-xs tracking-[0.16em] text-muted uppercase">Final rank</p>
          <p className="mt-2 text-8xl font-bold tracking-[-0.05em] tabular-nums">#{data.rank}</p>
          <p className="mt-2 text-ink-soft">of {data.players} {data.players === 1 ? "player" : "players"} · <span className="font-semibold text-ink">{data.score} points</span></p>
          <Link href="/dashboard" className="btn-primary mt-8">Back to my learning</Link>
        </div>
      )}
    </Shell>
  );
}

function QuestionPad({ pin, q, msLeft, index, total, onDone }: {
  pin: string; q: NonNullable<PlayState["question"]>; msLeft: number; index: number; total: number; onDone: () => void;
}) {
  const left = useCountdown(msLeft, q.id);
  const [picked, setPicked] = useState<string[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const multi = q.type === "MULTIPLE";

  const send = (ids: string[]) => start(async () => {
    const r = await answerLive(pin, q.id, ids);
    if (!r.ok) setErr(r.error ?? "Couldn't send");
    onDone();
  });

  return (
    <div className="flex flex-1 flex-col gap-4">
      <div className="flex items-center justify-between font-mono text-xs tracking-wider text-muted uppercase">
        <span>Q{index + 1} / {total}{multi && " · pick all"}</span>
        <span className={cn("rounded-full px-2.5 py-1 tabular-nums", left < 5000 ? "bg-[#ff6b5a] text-ink" : "bg-ink text-lime")}>{Math.ceil(left / 1000)}s</span>
      </div>
      <p className="text-xl leading-snug font-semibold">{q.text}</p>
      <div className="grid flex-1 content-start gap-2.5">
        {q.options.map((o, i) => {
          const on = picked.includes(o.id);
          return (
            <button key={o.id} disabled={pending || left <= 0}
              onClick={() => (multi ? setPicked((p) => (on ? p.filter((x) => x !== o.id) : [...p, o.id])) : send([o.id]))}
              className={cn("flex min-h-16 items-center gap-3 rounded-2xl p-4 text-left text-lg font-semibold transition active:scale-[0.98] disabled:opacity-50",
                OPTION_STYLES[i % OPTION_STYLES.length], multi && on && "ring-4 ring-ink ring-offset-2 ring-offset-paper")}>
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-black/10 font-mono">{multi && on ? <Check className="size-4" strokeWidth={3} /> : letter(i)}</span>
              {o.text}
            </button>
          );
        })}
      </div>
      {err && <p className="text-center text-sm text-bad">{err}</p>}
      {multi && (
        <button onClick={() => send(picked)} disabled={pending || picked.length === 0 || left <= 0} className="btn-primary btn-lg w-full">
          {pending ? <Loader2 className="size-4 animate-spin" /> : "Submit answer"}
        </button>
      )}
    </div>
  );
}

function Shell({ children, title, nickname, score }: { children: React.ReactNode; title?: string; nickname?: string; score?: number }) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-5 py-6">
      <header className="flex items-center justify-between gap-3">
        <p className="truncate font-mono text-[11px] tracking-[0.14em] text-muted uppercase">{title ?? "Live quiz"}</p>
        {nickname && <p className="shrink-0 rounded-full bg-ink px-3 py-1 text-xs font-semibold text-[#f5f4ef]">{nickname} · <span className="tabular-nums text-lime">{score}</span></p>}
      </header>
      {children}
    </main>
  );
}

function Center({ title, body, icon }: { title: React.ReactNode; body?: string; icon?: React.ReactNode }) {
  return (
    <div className="m-auto text-center">
      {icon && <div className="mx-auto mb-4 grid size-16 place-items-center rounded-full bg-ink text-lime">{icon}</div>}
      <p className="text-4xl leading-[1.05] font-bold tracking-[-0.04em]">{title}</p>
      {body && <p className="mt-3 text-ink-soft">{body}</p>}
    </div>
  );
}
