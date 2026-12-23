"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Check, ChevronDown, ClipboardList, Code2, FileText, Link2, NotebookPen, PlayCircle } from "lucide-react";
import { cn } from "@/lib/utils";

type NavLesson = { id: string; title: string; type: string; done: boolean; durationMin?: number | null };
type NavModule = { id: string; title: string; lessons: NavLesson[] };
type NavQuiz = { id: string; title: string; done: boolean };

const ICONS = { VIDEO: PlayCircle, PDF: FileText, LINK: Link2, TEXT: NotebookPen, CODE: Code2 } as const;

function Status({ done, type, active }: { done: boolean; type?: string; active: boolean }) {
  const Icon = type ? ICONS[type as keyof typeof ICONS] ?? NotebookPen : ClipboardList;
  if (done) return <span className="grid size-6 shrink-0 place-items-center rounded-full bg-lime text-ink"><Check className="size-3.5" strokeWidth={3} /></span>;
  return (
    <span className={cn("grid size-6 shrink-0 place-items-center rounded-full border",
      active ? "border-white/25 text-[#f5f4ef]" : "border-black/15 bg-card text-muted")}>
      <Icon className="size-3.5" />
    </span>
  );
}

export function LearnNav({ slug, modules, quizzes }: { slug: string; modules: NavModule[]; quizzes: NavQuiz[] }) {
  const path = usePathname();
  const row = (active: boolean) =>
    cn("flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm transition",
      active ? "bg-ink font-semibold text-[#f5f4ef]" : "text-ink-soft hover:bg-paper hover:text-ink");

  return (
    <nav className="space-y-1" aria-label="Course content">
      {modules.map((m, i) => {
        const doneCount = m.lessons.filter((l) => l.done).length;
        const complete = m.lessons.length > 0 && doneCount === m.lessons.length;
        return (
          <details key={m.id} open className="group">
            <summary className="flex cursor-pointer list-none items-center gap-2.5 rounded-xl px-2.5 py-2.5 hover:bg-paper [&::-webkit-details-marker]:hidden">
              <span className={cn("grid size-6 shrink-0 place-items-center rounded-md font-mono text-[11px] font-bold",
                complete ? "bg-lime text-ink" : "bg-paper-2 text-ink-soft")}>{i + 1}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-semibold text-ink">{m.title}</span>
                <span className="block font-mono text-[10px] tracking-wide text-muted">{doneCount}/{m.lessons.length} done</span>
              </span>
              <ChevronDown className="size-4 shrink-0 text-muted transition group-open:rotate-180" />
            </summary>
            <ul className="mt-0.5 mb-2 ml-[1.35rem] space-y-0.5 border-l border-line pl-2">
              {m.lessons.map((l) => {
                const href = `/learn/${slug}/lesson/${l.id}`;
                const active = path === href;
                return (
                  <li key={l.id}>
                    <Link href={href} className={row(active)} aria-current={active ? "page" : undefined}>
                      <Status done={l.done} type={l.type} active={active} />
                      <span className="line-clamp-2 flex-1">{l.title}</span>
                      {l.durationMin ? <span className={cn("shrink-0 font-mono text-[10px]", active ? "text-[#f5f4ef]/60" : "text-muted")}>{l.durationMin}m</span> : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </details>
        );
      })}
      {quizzes.length > 0 && (
        <div className="border-t border-line pt-2">
          <p className="px-2.5 py-1.5 font-mono text-[10px] font-medium tracking-[0.16em] text-muted uppercase">Quizzes</p>
          <ul className="space-y-0.5">
            {quizzes.map((q) => {
              const href = `/learn/${slug}/quiz/${q.id}`;
              const active = path.startsWith(href);
              return (
                <li key={q.id}>
                  <Link href={href} className={row(active)} aria-current={active ? "page" : undefined}>
                    <Status done={q.done} active={active} />
                    <span className="flex-1">{q.title}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </nav>
  );
}
