import Link from "next/link";
import { ArrowRight, Award, ClipboardList, Info, Layers, PartyPopper } from "lucide-react";
import { db } from "@/lib/db";
import { loadLearning } from "@/lib/learn";
import { EmptyState } from "@/components/ui";
import { LessonIcon } from "@/components/visuals";
import { cn } from "@/lib/utils";

export default async function LearnHome(props: PageProps<"/learn/[slug]">) {
  const { slug } = await props.params;
  const { program, lessons, doneLessons, passedQuizzes, enrollment, user } = await loadLearning(slug);
  const next = lessons.find((l) => !doneLessons.has(l.id));
  const nextQuiz = program.quizzes.find((q) => !passedQuizzes.has(q.id));
  const cert = enrollment?.status === "COMPLETED"
    ? await db.certificate.findUnique({ where: { userId_programId: { userId: user.id, programId: program.id } } })
    : null;

  return (
    <div className="space-y-6">
      {enrollment?.status === "COMPLETED" && (
        <div className="relative overflow-hidden rounded-[24px] bg-lime p-6 text-ink sm:p-8">
          <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <span className="icon-tile size-14 bg-ink text-lime"><PartyPopper className="size-7" /></span>
              <div>
                <p className="text-3xl font-bold tracking-[-0.03em]">Program <span className="serif-italic font-normal">completed.</span></p>
                <p className="text-ink/70">You finished every lesson and quiz. Brilliant work.</p>
              </div>
            </div>
            {cert && <Link href={`/certificate/${cert.code}`} className="btn-primary"><Award className="size-4" />View certificate</Link>}
          </div>
        </div>
      )}

      <div className="card p-6 sm:p-8">
        <p className="eyebrow">Overview</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">{program.title}</h1>
        {program.tagline && <p className="mt-2 text-ink-soft">{program.tagline}</p>}
        <div className="mt-6 flex flex-wrap gap-3">
          {next ? (
            <Link href={`/learn/${slug}/lesson/${next.id}`} className="btn-primary btn-lg">
              {doneLessons.size === 0 ? "Start learning" : "Continue"} <ArrowRight className="size-4" />
            </Link>
          ) : nextQuiz ? (
            <Link href={`/learn/${slug}/quiz/${nextQuiz.id}`} className="btn-primary btn-lg">Take quiz: {nextQuiz.title} <ArrowRight className="size-4" /></Link>
          ) : null}
          <Link href={`/programs/${slug}`} className="btn-ghost btn-lg"><Info className="size-4" />Program details</Link>
        </div>
        {next && (
          <div className="mt-6 flex items-center gap-3 rounded-2xl border border-line bg-paper p-4">
            <LessonIcon type={next.type} />
            <div className="min-w-0 text-sm">
              <p className="text-xs font-semibold text-muted uppercase">Up next</p>
              <p className="truncate font-semibold">{next.title}</p>
            </div>
          </div>
        )}
      </div>

      {lessons.length === 0 && program.quizzes.length === 0 ? (
        <EmptyState icon={Layers} title="Content coming soon" body="Resources for this program haven't been added yet. Check back after the session." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-3">
          {[
            { icon: Layers, label: "Lessons", v: <>{doneLessons.size}<span className="text-base text-muted">/{lessons.length}</span></>, tone: "bg-brand-soft text-brand" },
            { icon: ClipboardList, label: "Quizzes passed", v: <>{passedQuizzes.size}<span className="text-base text-muted">/{program.quizzes.length}</span></>, tone: "bg-ink text-lime" },
            { icon: Award, label: "Certificate", v: <span className="text-base">{program.certificateEnabled ? (cert ? "Earned ✓" : "On completion") : "Not offered"}</span>, tone: "bg-lime text-ink" },
          ].map((s) => (
            <div key={s.label} className="card flex items-center gap-4 p-5">
              <span className={cn("icon-tile", s.tone)}><s.icon className="size-5" /></span>
              <div>
                <p className="text-xs font-semibold text-muted uppercase">{s.label}</p>
                <p className="text-2xl font-bold">{s.v}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
