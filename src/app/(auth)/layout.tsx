import Link from "next/link";
import { ArrowLeft, Award, BarChart3, CheckCircle2, ClipboardCheck, MonitorPlay } from "lucide-react";
import { Logo } from "@/components/logo";

const POINTS = [
  { icon: MonitorPlay, t: "Recordings, slides & notes", d: "Every session resource, module by module" },
  { icon: ClipboardCheck, t: "Quizzes with instant results", d: "See your score and explanations right away" },
  { icon: BarChart3, t: "Progress tracking", d: "Always know what's left to finish" },
  { icon: Award, t: "Verifiable certificates", d: "Share a code anyone can check" },
];

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <aside className="surface-dark relative m-3 hidden overflow-hidden rounded-[28px] p-10 lg:flex lg:flex-col">
        <div className="relative"><Logo light /></div>
        <div className="relative my-auto max-w-md">
          <p className="font-mono text-[11px] tracking-[0.16em] text-[#f5f4ef]/50 uppercase"><span className="mr-2 inline-block size-1.5 rounded-full bg-lime align-middle" />Learning hub</p>
          <h2 className="mt-5 text-[2.75rem] leading-[1.02] font-bold tracking-[-0.04em]">
            Every workshop &amp; FDP resource, <span className="hl">in one place.</span>
          </h2>
          <ul className="mt-10 space-y-5">
            {POINTS.map((p) => (
              <li key={p.t} className="flex gap-4">
                <span className="icon-tile border border-white/10 text-lime"><p.icon className="size-5" /></span>
                <div><p className="font-semibold">{p.t}</p><p className="text-sm text-[#f5f4ef]/55">{p.d}</p></div>
              </li>
            ))}
          </ul>
          <div className="mt-10 flex items-center gap-3 rounded-2xl border border-dashed border-white/20 p-4">
            <CheckCircle2 className="size-5 shrink-0 text-lime" />
            <p className="text-sm text-[#f5f4ef]/75">Joining from a workshop? Keep the <b className="text-lime">access code</b> your coordinator shared handy.</p>
          </div>
        </div>
        <p className="relative font-mono text-xs text-[#f5f4ef]/45">
          ← Back to <Link href="https://codesprintlabs.com" className="underline hover:text-lime">codesprintlabs.com</Link>
        </p>
      </aside>
      <main className="relative flex flex-col px-5 pt-[calc(1rem+env(safe-area-inset-top))] pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:items-center sm:justify-center sm:p-10">
        <div className="mb-8 flex items-center justify-between sm:hidden">
          <Link href="/" aria-label="Back to home" className="grid size-10 place-items-center rounded-full border border-line bg-card"><ArrowLeft className="size-4" /></Link>
          <Logo />
          <span className="size-10" aria-hidden />
        </div>
        <div className="relative w-full max-w-md animate-fade-up">
          <div className="mb-8 hidden sm:block lg:hidden"><Logo /></div>
          <div className="sm:card sm:p-8 sm:shadow-[var(--shadow-lift)]">{children}</div>
        </div>
      </main>
    </div>
  );
}
