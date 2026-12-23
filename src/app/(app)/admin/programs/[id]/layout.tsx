import Link from "next/link";
import { requireProgramAccess } from "@/lib/auth";
import { db } from "@/lib/db";
import { cn } from "@/lib/utils";
import { ChevronRight, ExternalLink, Users, Layers, ClipboardList } from "lucide-react";
import { TYPE_META } from "@/components/visuals";
import { ProgramTabs } from "./program-tabs";

export default async function ProgramAdminLayout(props: LayoutProps<"/admin/programs/[id]">) {
  const { id } = await props.params;
  const { program } = await requireProgramAccess(id);
  const meta = TYPE_META[program.type];
  const [learners, lessons, quizzes] = await Promise.all([
    db.enrollment.count({ where: { programId: id, status: { in: ["ACTIVE", "COMPLETED"] } } }),
    db.lesson.count({ where: { module: { programId: id } } }),
    db.quiz.count({ where: { programId: id } }),
  ]);
  return (
    <>
      <nav className="mb-4 flex items-center gap-1 text-sm text-muted">
        <Link href="/admin" className="hover:text-ink">Admin</Link>
        <ChevronRight className="size-3.5" />
        <Link href="/admin/programs" className="hover:text-ink">Programs</Link>
        <ChevronRight className="size-3.5" />
        <span className="truncate text-ink">{program.title}</span>
      </nav>
      <div className="card mb-0 flex flex-col gap-4 rounded-b-none border-b-0 p-5 sm:flex-row sm:items-center sm:p-6">
        <span className={cn("icon-tile size-14 shrink-0 rounded-2xl", meta.tile)}><meta.icon className="size-6" /></span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[11px] tracking-[0.14em] text-muted uppercase">{meta.label}</span>
            {program.published
              ? <span className="badge-ok"><span className="size-1.5 rounded-full bg-ok" />Live</span>
              : <span className="badge-muted">Draft</span>}
          </div>
          <h1 className="mt-1 truncate text-xl font-bold tracking-[-0.02em] sm:text-2xl">{program.title}</h1>
          <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-soft">
            <span className="inline-flex items-center gap-1"><Users className="size-3.5" />{learners} learners</span>
            <span className="inline-flex items-center gap-1"><Layers className="size-3.5" />{lessons} lessons</span>
            <span className="inline-flex items-center gap-1"><ClipboardList className="size-3.5" />{quizzes} quizzes</span>
          </p>
        </div>
        <div className="flex shrink-0 gap-2">
          <Link href={`/learn/${program.slug}`} className="btn-ghost btn-sm">Preview as learner</Link>
          <Link href={`/programs/${program.slug}`} className="btn-primary btn-sm" target="_blank"><ExternalLink className="size-3.5" />Public page</Link>
        </div>
      </div>
      <ProgramTabs id={id} />
      <div className="animate-fade-up">{props.children}</div>
    </>
  );
}
