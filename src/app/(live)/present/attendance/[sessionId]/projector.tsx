"use client";
import Link from "next/link";
import { ArrowLeft, Lock, Unlock, Users } from "lucide-react";
import { QR, useOrigin, usePoll } from "@/components/live-kit";
import { LogoMark } from "@/components/logo";
import { toggleSessionOpen } from "@/app/actions/attendance";
import { FormButton } from "@/components/submit-button";

type Feed = { open: boolean; token: string | null; count: number; enrolled: number; recent: { id: string; name: string }[] };

export function AttendanceProjector({ sessionId, title, program, backHref }: { sessionId: string; title: string; program: string; backHref: string }) {
  // token rotates every 20s; poll a little faster so the QR is never stale
  const { data, refresh } = usePoll<Feed>(`/api/attendance/${sessionId}`, 3000);
  const origin = useOrigin();
  const url = data?.token && origin ? `${origin}/attend/${sessionId}?t=${data.token}` : "";

  return (
    <main className="surface-dark flex min-h-screen flex-1 flex-col p-6 sm:p-10">
      <header className="flex items-center justify-between gap-4">
        <Link href={backHref} className="flex items-center gap-2 text-sm text-[#f5f4ef]/60 hover:text-lime"><ArrowLeft className="size-4" />Back</Link>
        <p className="flex items-center gap-2 text-sm font-bold"><LogoMark inverted />CodeSprint Labs</p>
      </header>

      <div className="grid flex-1 items-center gap-10 py-8 lg:grid-cols-[1fr_auto]">
        <div>
          <p className="font-mono text-xs tracking-[0.16em] text-[#f5f4ef]/50 uppercase">
            <span className={`mr-2 inline-block size-2 rounded-full align-middle ${data?.open ? "animate-pulse bg-lime" : "bg-white/30"}`} />
            {data?.open ? "Check-in open" : "Check-in closed"} · {program}
          </p>
          <h1 className="mt-4 text-5xl leading-[0.98] font-bold tracking-[-0.045em] sm:text-7xl">{title}</h1>
          <p className="mt-6 max-w-lg text-xl text-[#f5f4ef]/70">
            Scan with your phone camera and tap <span className="hl">Mark me present.</span>
          </p>
          <p className="mt-3 text-sm text-[#f5f4ef]/45">Sign in to the LMS beforehand. The code changes every 20 seconds, so a forwarded photo stops working.</p>

          <div className="mt-10 flex items-end gap-4">
            <p className="text-8xl leading-none font-bold tracking-[-0.05em] tabular-nums text-lime">{data?.count ?? 0}</p>
            <p className="pb-2 font-mono text-sm tracking-wider text-[#f5f4ef]/50 uppercase"><Users className="mr-1 inline size-4" />of {data?.enrolled ?? 0} checked in</p>
          </div>
          <ul className="mt-6 flex flex-wrap gap-2">
            {data?.recent.map((r) => (
              <li key={r.id} className="animate-fade-up rounded-full border border-white/15 px-3 py-1 text-sm">{r.name}</li>
            ))}
          </ul>
        </div>

        <div className="flex flex-col items-center gap-4">
          <div className="grid size-[min(80vw,440px)] place-items-center rounded-[28px] bg-card p-5">
            {url ? <QR value={url} className="size-full [&_svg]:size-full" /> : (
              <p className="px-8 text-center font-mono text-sm text-muted uppercase">{data && !data.open ? "Open check-in to show the code" : "Loading…"}</p>
            )}
          </div>
          <form action={async (fd) => { await toggleSessionOpen(fd); refresh(); }}>
            <input type="hidden" name="sessionId" value={sessionId} />
            <FormButton className={data?.open ? "btn-glass" : "btn-accent"}>
              {data?.open ? <><Lock className="size-4" />Close check-in</> : <><Unlock className="size-4" />Open check-in</>}
            </FormButton>
          </form>
        </div>
      </div>
    </main>
  );
}
