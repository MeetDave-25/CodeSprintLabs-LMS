import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import {
  ArrowRight, Award, BarChart3, CalendarDays, CheckCircle2, ClipboardList, Clock, Hourglass, Layers, MapPin, Users,
} from "lucide-react";
import { db } from "@/lib/db";
import { getUser, isStaff } from "@/lib/auth";
import { renderMarkdown } from "@/lib/markdown";
import { AUDIENCE_SHORT, MODE_LABEL, formatDate, plural, cn } from "@/lib/utils";
import { Avatar, LessonIcon, TYPE_META } from "@/components/visuals";
import { EnrollForm } from "./enroll-form";

async function load(slug: string) {
  return db.program.findUnique({
    where: { slug },
    include: {
      instructor: { select: { name: true } },
      modules: { orderBy: { order: "asc" }, include: { lessons: { orderBy: { order: "asc" }, select: { id: true, title: true, type: true, durationMin: true } } } },
      quizzes: { where: { published: true }, orderBy: { order: "asc" }, select: { id: true, title: true, timeLimitMin: true, _count: { select: { questions: true } } } },
      _count: { select: { enrollments: true } },
    },
  });
}

export async function generateMetadata(props: PageProps<"/programs/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const p = await db.program.findUnique({ where: { slug }, select: { title: true, tagline: true } });
  return { title: p?.title ?? "Program", description: p?.tagline ?? undefined };
}

export default async function ProgramPage(props: PageProps<"/programs/[slug]">) {
  const { slug } = await props.params;
  const [program, user] = await Promise.all([load(slug), getUser()]);
  if (!program) notFound();
  if (!program.published && !(user && isStaff(user.role))) notFound();

  const enrollment = user
    ? await db.enrollment.findUnique({ where: { userId_programId: { userId: user.id, programId: program.id } } })
    : null;
  const lessonCount = program.modules.reduce((n, m) => n + m.lessons.length, 0);
  const minutes = program.modules.reduce((n, m) => n + m.lessons.reduce((k, l) => k + (l.durationMin ?? 0), 0), 0);
  const meta = TYPE_META[program.type];
  const TypeIcon = meta.icon;

  const facts = [
    program.durationText && { icon: Clock, k: "Duration", v: program.durationText },
    program.startDate && { icon: CalendarDays, k: "Dates", v: `${formatDate(program.startDate)}${program.endDate ? ` – ${formatDate(program.endDate)}` : ""}` },
    { icon: MapPin, k: "Mode", v: MODE_LABEL[program.mode] },
    { icon: Users, k: "For", v: AUDIENCE_SHORT[program.audience] },
    program.level && { icon: BarChart3, k: "Level", v: program.level },
  ].filter(Boolean) as { icon: typeof Clock; k: string; v: string }[];

  return (
    <>
      <section className="px-3 pt-3 sm:px-4 sm:pt-4">
       <div className={cn("relative overflow-hidden rounded-[28px]", meta.cover)}>
        <div className="container-x relative grid gap-10 py-12 md:grid-cols-[1fr_360px] md:py-16">
          <div className="animate-fade-up">
            <nav className={cn("mb-5 font-mono text-[11px] tracking-[0.14em] uppercase", meta.coverMuted)}>
              <Link href="/programs" className="hover:underline">Programs</Link> <span className="mx-1">/</span> {meta.label}
            </nav>
            <div className="flex flex-wrap gap-2">
              <span className={cn("badge", meta.chip)}><TypeIcon className="size-3.5" />{meta.label}</span>
              {!program.published && <span className="badge-warn">Draft</span>}
              {program._count.enrollments > 0 && <span className={cn("badge border", meta.dark ? "border-white/20" : "border-black/20")}><Users className="size-3.5" />{program._count.enrollments} enrolled</span>}
            </div>
            <h1 className="mt-5 text-4xl leading-[1.02] font-bold tracking-[-0.04em] sm:text-6xl">{program.title}</h1>
            {program.tagline && <p className={cn("mt-4 max-w-2xl text-lg", meta.coverMuted)}>{program.tagline}</p>}
            {program.instructor && (
              <div className="mt-6 flex items-center gap-3">
                <Avatar name={program.instructor.name} />
                <div className="text-sm"><p className={meta.coverMuted}>Instructor</p><p className="font-semibold">{program.instructor.name}</p></div>
              </div>
            )}
            <dl className="mt-8 grid max-w-2xl grid-cols-2 gap-3 sm:grid-cols-3">
              {facts.map((f) => (
                <div key={f.k} className={cn("rounded-xl border p-3", meta.dark ? "border-white/15" : "border-black/15")}>
                  <dt className={cn("flex items-center gap-1.5 font-mono text-[10px] tracking-[0.12em] uppercase", meta.coverMuted)}><f.icon className="size-3.5" />{f.k}</dt>
                  <dd className="mt-0.5 text-sm font-semibold">{f.v}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="md:pt-10">
            <div id="join" className="card sticky top-24 scroll-mt-20 p-6 text-ink shadow-[var(--shadow-lift)]">
              <div className="mb-5 grid grid-cols-3 gap-2 text-center">
                {[
                  { icon: Layers, v: lessonCount, l: "lessons" },
                  { icon: ClipboardList, v: program.quizzes.length, l: "quizzes" },
                  { icon: Hourglass, v: minutes ? `${Math.round(minutes / 6) / 10}h` : "–", l: "content" },
                ].map((s) => (
                  <div key={s.l} className="rounded-xl bg-paper p-2.5">
                    <s.icon className="mx-auto size-4 text-muted" />
                    <p className="mt-1 text-lg font-bold tabular-nums">{s.v}</p>
                    <p className="text-[11px] text-muted">{s.l}</p>
                  </div>
                ))}
              </div>
              {enrollment && (enrollment.status === "ACTIVE" || enrollment.status === "COMPLETED") ? (
                <>
                  <p className="flex items-center gap-2 font-semibold">
                    <CheckCircle2 className="size-5 text-ok" />
                    {enrollment.status === "COMPLETED" ? "You completed this program 🎉" : "You're enrolled"}
                  </p>
                  <Link href={`/learn/${program.slug}`} className="btn-primary mt-4 w-full">
                    {enrollment.status === "COMPLETED" ? "Review content" : "Continue learning"} <ArrowRight className="size-4" />
                  </Link>
                </>
              ) : enrollment?.status === "PENDING" ? (
                <div className="rounded-xl border border-warn/20 bg-warn-soft p-4">
                  <p className="flex items-center gap-2 font-semibold text-warn"><Hourglass className="size-4" />Awaiting approval</p>
                  <p className="mt-1 text-sm text-ink-soft">Your request was received. You&apos;ll get access once the team approves it.</p>
                </div>
              ) : user ? (
                <EnrollForm programId={program.id} mode={program.enrollMode} rejected={enrollment?.status === "REJECTED"} />
              ) : (
                <>
                  <p className="font-semibold">Join this program</p>
                  <p className="mt-1 text-sm text-ink-soft">Create a free account to access the resources and quizzes.</p>
                  <Link href={`/register?next=/programs/${program.slug}`} className="btn-primary mt-4 w-full">Create free account</Link>
                  <Link href={`/login?next=/programs/${program.slug}`} className="btn-ghost mt-2 w-full">I already have an account</Link>
                </>
              )}
              {program.certificateEnabled && (
                <div className="mt-5 flex items-center gap-3 rounded-xl border border-dashed border-black/20 p-3 text-sm">
                  <span className="icon-tile size-9 bg-lime text-ink"><Award className="size-4" /></span>
                  <span className="text-ink-soft">Earn a <b className="text-ink">verifiable certificate</b> on completion</span>
                </div>
              )}
            </div>
          </div>
        </div>
       </div>
      </section>

      <div className="container-x grid gap-10 py-12 md:grid-cols-[1fr_360px]">
        <div>
          {program.description && (
            <section className="card mb-8 p-6 sm:p-8">
              <h2 className="mb-4 text-xl font-bold">About this program</h2>
              <div className="prose-notes" dangerouslySetInnerHTML={{ __html: renderMarkdown(program.description) }} />
            </section>
          )}
          <section>
            <div className="mb-4 flex items-end justify-between">
              <h2 className="text-xl font-bold">Curriculum</h2>
              <p className="text-sm text-muted">{plural(program.modules.length, "module")} · {plural(lessonCount, "lesson")}</p>
            </div>
            {program.modules.length === 0 ? (
              <p className="card p-6 text-muted">The curriculum will be published soon.</p>
            ) : (
              <ol className="space-y-3">
                {program.modules.map((m, i) => (
                  <li key={m.id}>
                    <details className="card group overflow-hidden" open={i === 0}>
                      <summary className="flex cursor-pointer list-none items-center gap-4 px-5 py-4 hover:bg-paper [&::-webkit-details-marker]:hidden">
                        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-soft font-mono text-sm font-bold text-brand">{String(i + 1).padStart(2, "0")}</span>
                        <span className="flex-1 font-semibold">{m.title}</span>
                        <span className="text-xs text-muted">{plural(m.lessons.length, "lesson")}</span>
                        <span className="text-muted transition group-open:rotate-180">⌄</span>
                      </summary>
                      <ul className="divide-y divide-line border-t border-line">
                        {m.lessons.map((l) => (
                          <li key={l.id} className="flex items-center gap-3 px-5 py-3 text-sm">
                            <LessonIcon type={l.type} size="sm" />
                            <span className="flex-1">{l.title}</span>
                            {l.durationMin && <span className="text-xs text-muted">{l.durationMin} min</span>}
                          </li>
                        ))}
                      </ul>
                    </details>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>
        {program.quizzes.length > 0 && (
          <aside>
            <h2 className="mb-4 text-xl font-bold">Assessments</h2>
            <ul className="space-y-3">
              {program.quizzes.map((q) => (
                <li key={q.id} className="card flex items-center gap-3 p-4">
                  <span className="icon-tile size-10 bg-brand-soft text-brand"><ClipboardList className="size-5" /></span>
                  <div className="flex-1">
                    <p className="text-sm font-semibold">{q.title}</p>
                    <p className="text-xs text-muted">{plural(q._count.questions, "question")}{q.timeLimitMin && ` · ${q.timeLimitMin} min`}</p>
                  </div>
                </li>
              ))}
            </ul>
          </aside>
        )}
      </div>
      {/* Phones: the main action stays in thumb reach, just above the tab bar */}
      <div className="no-print fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-30 border-t border-black/10 bg-card/95 px-4 py-2.5 backdrop-blur md:hidden">
        {enrollment && (enrollment.status === "ACTIVE" || enrollment.status === "COMPLETED") ? (
          <Link href={`/learn/${program.slug}`} className="btn-primary w-full justify-center">
            {enrollment.status === "COMPLETED" ? "Review content" : "Continue learning"} <ArrowRight className="size-4" />
          </Link>
        ) : enrollment?.status === "PENDING" ? (
          <p className="flex items-center justify-center gap-2 py-2 text-sm font-semibold text-warn"><Hourglass className="size-4" />Awaiting approval</p>
        ) : user ? (
          <a href="#join" className="btn-primary w-full justify-center">Join program <ArrowRight className="size-4" /></a>
        ) : (
          <div className="grid grid-cols-[1fr_auto] gap-2">
            <Link href={`/register?next=/programs/${program.slug}`} className="btn-primary justify-center">Create free account</Link>
            <Link href={`/login?next=/programs/${program.slug}`} className="btn-ghost">Sign in</Link>
          </div>
        )}
      </div>
      <div className="h-16 md:hidden" aria-hidden />
    </>
  );
}
