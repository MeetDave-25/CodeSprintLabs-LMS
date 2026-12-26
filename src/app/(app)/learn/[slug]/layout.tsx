import Link from "next/link";
import { ChevronRight, Eye } from "lucide-react";
import { loadLearning } from "@/lib/learn";
import { TYPE_META } from "@/components/visuals";
import { cn } from "@/lib/utils";
import { LearnNav } from "./learn-nav";

/** Course player: course header + curriculum panel + lesson area. */
export default async function LearnLayout(props: LayoutProps<"/learn/[slug]">) {
  const { slug } = await props.params;
  const { program, lessons, doneLessons, passedQuizzes, enrollment, user } = await loadLearning(slug);
  const total = lessons.length + program.quizzes.length;
  const done = doneLessons.size + passedQuizzes.size;
  const percent = total ? Math.round((done / total) * 100) : 0;
  const meta = TYPE_META[program.type];

  return (
    <div className="mx-auto w-full max-w-[1400px] px-4 py-5 sm:px-6 lg:px-8">
      <div className="no-print mb-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="min-w-0">
          <nav className="flex items-center gap-1 text-xs text-muted" aria-label="Breadcrumb">
            <Link href="/courses" className="hover:text-ink">My courses</Link>
            <ChevronRight className="size-3.5" />
            <Link href={`/learn/${slug}`} className="truncate hover:text-ink">{meta.label}</Link>
          </nav>
          <Link href={`/learn/${slug}`} className="mt-1 block truncate text-lg font-bold tracking-[-0.02em] hover:underline sm:text-xl">{program.title}</Link>
        </div>
        <div className="flex items-center gap-3 md:w-72">
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-black/10">
            <div className={cn("bar-fill h-full rounded-full", percent === 100 ? "bg-ok" : "bg-ink")} style={{ width: `${percent}%` }} />
          </div>
          <span className="shrink-0 font-mono text-xs text-muted tabular-nums"><b className="text-ink">{percent}%</b> · {done}/{total}</span>
        </div>
      </div>

      {!enrollment && (
        <p className="no-print mb-4 flex items-center gap-2 rounded-xl border border-warn/30 bg-warn-soft px-4 py-2 text-xs text-warn">
          <Eye className="size-3.5" />Preview mode: you&apos;re viewing as {user.role.toLowerCase()}, so progress isn&apos;t saved.
        </p>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
        <aside className="no-print order-last lg:order-none lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:self-start lg:overflow-y-auto">
          <div className="card overflow-hidden">
            <div className="panel-title">
              <span>Course content</span>
              <span className="font-mono text-xs font-normal text-muted">{done}/{total}</span>
            </div>
            <div className="p-2">
              <LearnNav
                slug={slug}
                modules={program.modules.map((m) => ({
                  id: m.id,
                  title: m.title,
                  lessons: m.lessons.map((l) => ({ id: l.id, title: l.title, type: l.type, done: doneLessons.has(l.id), durationMin: l.durationMin })),
                }))}
                quizzes={program.quizzes.map((q) => ({ id: q.id, title: q.title, done: passedQuizzes.has(q.id) }))}
              />
            </div>
          </div>
        </aside>
        {/* fade-in, not fade-up: lesson and quiz pages pin their action bar to the screen */}
        <div className="min-w-0 animate-fade-in">{props.children}</div>
      </div>
    </div>
  );
}
