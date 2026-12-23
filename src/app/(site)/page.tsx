import Link from "next/link";
import {
  ArrowRight, ArrowUpRight, Award, BarChart3, Check, CheckCircle2, Code2, Flame, Lock, PlayCircle,
  QrCode, Search, ShieldCheck, Swords, Trophy, Video,
} from "lucide-react";
import { db } from "@/lib/db";
import { ProgramCard } from "@/components/program-card";
import { cn } from "@/lib/utils";

const FEATURES = [
  { icon: Video, title: "Course player", body: "Recordings, slides, notes and links in one place, with lesson-by-lesson progress.", tile: "bg-ink text-lime" },
  { icon: CheckCircle2, title: "Quizzes & grading", body: "Timed quizzes, instant scores, pass marks and retakes, all graded automatically.", tile: "bg-lime text-ink" },
  { icon: QrCode, title: "QR attendance", body: "Instructors show a QR code in class; learners scan to check in. No roll call.", tile: "bg-info-soft text-info" },
  { icon: Swords, title: "Live quiz battles", body: "Run a live quiz on the projector. Learners join from their phones with a PIN.", tile: "bg-warn-soft text-warn" },
  { icon: Code2, title: "Coding labs", body: "Write and run JavaScript and Python right in the browser, checked against tests.", tile: "bg-paper-2 text-ink" },
  { icon: ShieldCheck, title: "Verifiable certificates", body: "Every certificate has a QR code and a public verify link. Share it on LinkedIn.", tile: "bg-ink text-lime" },
  { icon: Flame, title: "Streaks, XP & badges", body: "Daily streaks, levels and a leaderboard keep learners coming back.", tile: "bg-lime text-ink" },
  { icon: BarChart3, title: "College reports", body: "Coordinators see attendance, progress and certificates for their students.", tile: "bg-info-soft text-info" },
];

export default async function HomePage() {
  const [featured, counts, learners, certs] = await Promise.all([
    db.program.findMany({
      where: { published: true },
      orderBy: [{ startDate: "desc" }, { createdAt: "desc" }],
      take: 6,
      include: { _count: { select: { modules: true, quizzes: true } } },
    }),
    db.program.groupBy({ by: ["type"], where: { published: true }, _count: true }),
    db.user.count({ where: { role: { in: ["STUDENT", "FACULTY"] } } }),
    db.certificate.count(),
  ]);
  const count = (t: string) => counts.find((c) => c.type === t)?._count ?? 0;
  const programs = counts.reduce((n, c) => n + c._count, 0);
  // Only show numbers that are worth showing
  const stats = [
    { v: programs, l: "Live programs" },
    { v: learners, l: "Learners" },
    { v: certs, l: "Certificates issued" },
  ].filter((s) => s.v >= 5);
  const sample = featured[0]?.title ?? "Full-Stack Web Development";

  return (
    <>
      {/* ───────── Hero ───────── */}
      <section className="container-x grid grid-cols-1 items-center gap-10 pt-6 pb-10 sm:pt-12 sm:pb-20 lg:grid-cols-[1fr_1.05fr] lg:gap-12 lg:pt-20">
        <div className="min-w-0 animate-fade-up">
          <p className="eyebrow"><span className="size-1.5 rounded-full bg-lime ring-2 ring-ink/80" />CodeSprint Labs LMS</p>
          <h1 className="mt-4 text-[clamp(2.1rem,4.4vw,3.7rem)] leading-[1.02] font-bold tracking-[-0.045em] sm:mt-5">
            Every workshop, FDP and course, <span className="hl">in one place.</span>
          </h1>
          <p className="mt-4 max-w-xl text-base text-ink-soft sm:mt-5 sm:text-lg">
            Watch the recordings, open the slides, take the quizzes, practise code and earn a certificate
            anyone can verify. Built for students, faculty and the colleges that host us.
          </p>

          <form action="/programs" className="mt-6 flex max-w-lg items-center gap-2 rounded-2xl border border-black/10 bg-card p-1.5 shadow-[var(--shadow-soft)] focus-within:ring-2 focus-within:ring-ink/80">
            <Search className="ml-2.5 size-5 shrink-0 text-muted" />
            <input name="q" placeholder="Search programs, e.g. Python, React, AI…" aria-label="Search programs"
              className="min-w-0 flex-1 bg-transparent py-2 text-[15px] outline-none placeholder:text-muted" />
            <button className="btn-primary shrink-0">Search</button>
          </form>

          <div className="mt-4 flex flex-wrap items-center gap-2 sm:gap-3">
            <Link href="/register" className="btn-accent w-full justify-center sm:w-auto">
              Create free account <span className="btn-dot"><ArrowRight className="size-3.5" /></span>
            </Link>
            <Link href="/play" className="btn-ghost hidden sm:inline-flex"><Swords className="size-4" />Join a live quiz</Link>
          </div>

          {stats.length > 0 ? (
            <dl className="mt-8 flex flex-wrap gap-x-10 gap-y-4">
              {stats.map((s) => (
                <div key={s.l}>
                  <dt className="font-mono text-[11px] tracking-[0.14em] text-muted uppercase">{s.l}</dt>
                  <dd className="text-3xl font-bold tracking-[-0.03em] tabular-nums">{s.v.toLocaleString("en-IN")}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm text-ink-soft sm:mt-10">
              {["Free for participants", "Works on mobile", "Verifiable certificates"].map((t) => (
                <li key={t} className="flex items-center gap-1.5"><Check className="size-4 text-ok" />{t}</li>
              ))}
            </ul>
          )}
        </div>

        <ProductPreview title={sample} />
      </section>

      {/* ───────── Features ───────── */}
      <section className="border-y border-black/10 bg-card">
        <div className="container-x py-12 sm:py-20">
          <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <p className="eyebrow">Everything in the platform</p>
              <h2 className="mt-3 text-3xl font-bold tracking-[-0.035em] sm:text-5xl">
                More than a folder of <span className="serif-italic font-normal">recordings.</span>
              </h2>
            </div>
            <p className="hidden max-w-sm text-ink-soft sm:block">One login for learning, live classes, practice and proof of what you learned.</p>
          </div>
          <div className="snap-row sm:grid-cols-2 sm:gap-px sm:overflow-hidden sm:rounded-[20px] sm:border sm:border-black/10 sm:bg-black/10 lg:grid-cols-4">
            {FEATURES.map((f, i) => (
              <div key={f.title} className="snap-item group animate-fade-up rounded-[20px] border border-black/10 bg-card p-5 transition-colors hover:bg-paper sm:rounded-none sm:border-0 sm:p-6" style={{ animationDelay: `${i * 50}ms` }}>
                <span className={cn("grid size-11 place-items-center rounded-xl transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:rotate-[-4deg]", f.tile)}>
                  <f.icon className="size-5" />
                </span>
                <h3 className="mt-5 font-semibold">{f.title}</h3>
                <p className="mt-1.5 text-sm text-ink-soft">{f.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ───────── Program types ───────── */}
      <section className="container-x py-12 sm:py-20">
        <div className="mb-6 max-w-2xl sm:mb-10">
          <p className="eyebrow">What we run</p>
          <h2 className="mt-3 text-3xl font-bold tracking-[-0.035em] sm:text-5xl">
            One hub for <span className="serif-italic font-normal">students</span> and <span className="serif-italic font-normal">faculty.</span>
          </h2>
        </div>
        <div className="snap-row sm:grid-cols-3 sm:gap-4">
          {[
            { t: "WORKSHOP", n: "Workshops", d: "Hands-on sessions for students on Web, AI, Python and more.", c: count("WORKSHOP"), cls: "bg-lime text-ink", sub: "text-ink/60" },
            { t: "FDP", n: "Faculty Development Programs", d: "Multi-day upskilling programs built for teaching faculty.", c: count("FDP"), cls: "surface-dark", sub: "text-[#f5f4ef]/55" },
            { t: "COURSE", n: "Self-paced courses", d: "Go at your own pace: Web, Python, Java, DSA and ML tracks.", c: count("COURSE"), cls: "card", sub: "text-muted" },
          ].map((x) => (
            <Link key={x.t} href={`/programs?type=${x.t}`}
              className={`snap-item group flex min-h-48 flex-col rounded-[20px] p-5 transition duration-300 hover:-translate-y-1 hover:shadow-[var(--shadow-lift)] sm:min-h-60 sm:p-6 ${x.cls}`}>
              <div className="flex items-start justify-between">
                <p className={`font-mono text-[11px] tracking-[0.14em] uppercase ${x.sub}`}>{x.c > 0 ? `${x.c} open now` : "Coming soon"}</p>
                <ArrowUpRight className="size-5 transition group-hover:rotate-45" />
              </div>
              <h3 className="mt-auto text-2xl font-bold tracking-[-0.02em]">{x.n}</h3>
              <p className={`mt-2 text-sm ${x.sub}`}>{x.d}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* ───────── Latest programs ───────── */}
      <section className="container-x pb-12 sm:pb-20">
        <div className="mb-5 flex items-end justify-between gap-4 sm:mb-8">
          <div>
            <p className="eyebrow">Fresh from the lab</p>
            <h2 className="mt-3 text-3xl font-bold tracking-[-0.035em] sm:text-4xl">Latest programs</h2>
          </div>
          <Link href="/programs" className="btn-ghost btn-sm">View all <ArrowRight className="size-4" /></Link>
        </div>
        {featured.length === 0 ? (
          <p className="card p-8 text-center text-muted">Programs will appear here once they are published.</p>
        ) : (
          <div className="snap-row sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
            {featured.map((p) => <div key={p.slug} className="snap-item"><ProgramCard p={p} /></div>)}
          </div>
        )}
      </section>

      {/* ───────── How it works ───────── */}
      <section className="px-3 sm:px-4">
        <div className="surface-dark rounded-[28px]">
          <div className="container-x grid gap-8 py-10 sm:gap-12 sm:py-16 lg:grid-cols-[1fr_1.6fr] lg:py-20">
            <div>
              <p className="font-mono text-[11px] tracking-[0.14em] text-[#f5f4ef]/50 uppercase">How it works</p>
              <h2 className="mt-3 text-3xl font-bold tracking-[-0.035em] sm:text-4xl">
                Session to certificate in <span className="text-lime">four steps.</span>
              </h2>
            </div>
            <ol className="grid grid-cols-2 gap-2.5 sm:gap-3">
              {[
                { t: "Create your account", d: "Sign up as a student or faculty member. Takes under a minute.", icon: Lock },
                { t: "Join your program", d: "Use the access code from your session, or request access.", icon: PlayCircle },
                { t: "Learn and practise", d: "Watch, read, code and check in to classes with a QR scan.", icon: Code2 },
                { t: "Pass and get certified", d: "Clear the quizzes to unlock a certificate with a verify link.", icon: Award },
              ].map((s, i) => (
                <li key={s.t} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 transition-colors hover:border-lime/40 hover:bg-white/[0.06] sm:p-5">
                  <div className="flex items-center justify-between">
                    <span className="grid size-9 place-items-center rounded-lg bg-lime text-ink"><s.icon className="size-4" /></span>
                    <span className="font-mono text-xs text-[#f5f4ef]/40">0{i + 1}</span>
                  </div>
                  <h3 className="mt-3 text-sm font-semibold sm:mt-4 sm:text-base">{s.t}</h3>
                  <p className="mt-1 hidden text-sm text-[#f5f4ef]/60 sm:block">{s.d}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* ───────── CTA for institutions ───────── */}
      <section className="container-x py-10 sm:py-16">
        <div className="flex flex-col gap-5 rounded-[28px] bg-lime p-6 sm:p-12 md:flex-row md:items-end md:justify-between">
          <div className="max-w-xl">
            <p className="font-mono text-[11px] tracking-[0.14em] text-ink/60 uppercase">For colleges & universities</p>
            <h2 className="mt-3 text-3xl font-bold tracking-[-0.035em] sm:text-4xl">
              Host a workshop or FDP at your <span className="serif-italic font-normal">institution.</span>
            </h2>
            <p className="mt-3 text-ink/70">We run the sessions. Your coordinator gets a live report of attendance, progress and certificates.</p>
          </div>
          <a href="https://codesprintlabs.com/contact" className="btn-primary btn-lg shrink-0">
            Talk to us <span className="btn-dot"><ArrowRight className="size-3.5" /></span>
          </a>
        </div>
      </section>
    </>
  );
}

/** An illustration of the course player, built in HTML so it stays crisp and on-brand. */
function ProductPreview({ title }: { title: string }) {
  const lessons = [
    { t: "Welcome & setup", done: true },
    { t: "HTML foundations", done: true },
    { t: "CSS layouts", done: true },
    { t: "JavaScript basics", now: true },
    { t: "Coding lab: DOM", code: true },
    { t: "Module quiz", quiz: true },
  ];
  return (
    <div className="relative mx-auto hidden w-full max-w-xl animate-fade-up [animation-delay:120ms] sm:block" aria-hidden>
      <div className="absolute -inset-4 -z-10 rounded-[36px] bg-[radial-gradient(circle_at_70%_20%,rgba(198,255,46,0.45),transparent_60%)]" />

      {/* window */}
      <div className="overflow-hidden rounded-[22px] border border-black/10 bg-card shadow-[var(--shadow-lift)]">
        <div className="flex items-center gap-1.5 border-b border-line bg-paper px-4 py-2.5">
          <span className="size-2.5 rounded-full bg-black/15" /><span className="size-2.5 rounded-full bg-black/15" /><span className="size-2.5 rounded-full bg-black/15" />
          <span className="ml-3 truncate rounded-md bg-card px-2.5 py-0.5 font-mono text-[10px] text-muted">learn.codesprintlabs.com</span>
        </div>
        <div className="grid grid-cols-[150px_1fr] sm:grid-cols-[170px_1fr]">
          <aside className="border-r border-line bg-paper/60 p-3">
            <p className="font-mono text-[9px] tracking-[0.14em] text-muted uppercase">Course content</p>
            <ul className="mt-2 space-y-1">
              {lessons.map((l) => (
                <li key={l.t} className={cn("flex items-center gap-2 rounded-lg px-2 py-1.5 text-[11px]", l.now && "bg-ink text-[#f5f4ef]")}>
                  <span className={cn("grid size-4 shrink-0 place-items-center rounded-full",
                    l.done ? "bg-lime text-ink" : l.now ? "bg-lime/90 text-ink" : "border border-black/15")}>
                    {l.done ? <Check className="size-2.5" strokeWidth={3} /> : l.code ? <Code2 className="size-2.5" /> : l.quiz ? <Trophy className="size-2.5" /> : null}
                  </span>
                  <span className="truncate">{l.t}</span>
                </li>
              ))}
            </ul>
          </aside>
          <div className="min-w-0 p-3 sm:p-4">
            <div className="surface-dark relative grid aspect-video place-items-center overflow-hidden rounded-xl">
              <div className="absolute inset-0 bg-[linear-gradient(135deg,transparent_40%,rgba(198,255,46,0.12))]" />
              <span className="grid size-12 place-items-center rounded-full bg-lime text-ink shadow-lg transition-transform"><PlayCircle className="size-6" /></span>
              <div className="absolute inset-x-3 bottom-3 h-1 overflow-hidden rounded-full bg-white/15"><div className="bar-fill h-full w-[42%] rounded-full bg-lime" /></div>
            </div>
            <p className="mt-3 font-mono text-[9px] tracking-[0.14em] text-muted uppercase">Module 2 · Lesson 4</p>
            <p className="truncate text-sm font-semibold">JavaScript basics</p>
            <div className="mt-3 flex items-center gap-2">
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-black/10"><div className="bar-fill h-full w-[68%] rounded-full bg-ink" /></div>
              <span className="font-mono text-[10px] text-muted">68%</span>
            </div>
            <p className="mt-2 truncate text-[11px] text-muted">{title}</p>
          </div>
        </div>
      </div>

      {/* floating: quiz result */}
      <div className="absolute -bottom-6 -left-3 w-52 animate-pop rounded-2xl border border-black/10 bg-card p-3 shadow-[var(--shadow-lift)] [animation-delay:500ms] sm:-left-8">
        <div className="flex items-center gap-2.5">
          <span className="grid size-9 place-items-center rounded-xl bg-lime text-ink"><CheckCircle2 className="size-5" /></span>
          <div>
            <p className="text-xs font-semibold">Quiz passed</p>
            <p className="text-[11px] text-muted">9 / 10 correct · +50 XP</p>
          </div>
        </div>
      </div>

      {/* floating: certificate */}
      <div className="absolute -top-6 -right-2 hidden w-44 rotate-[3deg] animate-pop rounded-2xl border border-black/10 bg-card p-3 shadow-[var(--shadow-lift)] [animation-delay:700ms] sm:block sm:-right-6">
        <div className="flex items-center justify-between">
          <Award className="size-4" />
          <span className="badge-ok text-[10px]"><ShieldCheck className="size-3" />Verified</span>
        </div>
        <p className="mt-2 serif-italic text-base leading-tight">Certificate of completion</p>
        <div className="mt-2 grid grid-cols-6 gap-0.5">
          {Array.from({ length: 18 }, (_, i) => (
            <span key={i} className={cn("aspect-square rounded-[2px]", [0, 2, 3, 7, 8, 10, 13, 15, 16].includes(i) ? "bg-ink" : "bg-black/10")} />
          ))}
        </div>
      </div>

      {/* floating: live quiz chip */}
      <div className="absolute -bottom-4 right-6 hidden animate-pop items-center gap-2 rounded-full bg-ink px-3 py-1.5 text-[11px] font-medium text-[#f5f4ef] shadow-lg [animation-delay:900ms] sm:flex">
        <span className="relative flex size-2"><span className="absolute inline-flex size-full animate-ping rounded-full bg-lime opacity-75" /><span className="relative inline-flex size-2 rounded-full bg-lime" /></span>
        Live quiz · PIN 482 913
      </div>
    </div>
  );
}
