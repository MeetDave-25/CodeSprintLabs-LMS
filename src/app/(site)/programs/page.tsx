import Link from "next/link";
import type { Metadata } from "next";
import { BookOpen, GraduationCap, LayoutGrid, Presentation, Search } from "lucide-react";
import { db } from "@/lib/db";
import { ProgramCard } from "@/components/program-card";
import { EmptyState } from "@/components/ui";
import { cn } from "@/lib/utils";
import type { Prisma } from "@/generated/prisma/client";

export const metadata: Metadata = { title: "Programs" };

const TYPES = [
  { v: "", l: "All", icon: LayoutGrid },
  { v: "WORKSHOP", l: "Workshops", icon: Presentation },
  { v: "FDP", l: "FDPs", icon: GraduationCap },
  { v: "COURSE", l: "Courses", icon: BookOpen },
] as const;

export default async function ProgramsPage(props: PageProps<"/programs">) {
  const sp = await props.searchParams;
  const type = typeof sp.type === "string" ? sp.type : "";
  const q = typeof sp.q === "string" ? sp.q.trim() : "";

  const where: Prisma.ProgramWhereInput = { published: true };
  if (type === "WORKSHOP" || type === "FDP" || type === "COURSE") where.type = type;
  if (q) where.OR = [{ title: { contains: q, mode: "insensitive" } }, { tagline: { contains: q, mode: "insensitive" } }];

  const programs = await db.program.findMany({
    where,
    orderBy: [{ startDate: "desc" }, { createdAt: "desc" }],
    include: { _count: { select: { modules: true, quizzes: true } } },
  });

  return (
    <>
      <section>
        <div className="container-x pt-14 pb-4">
          <p className="eyebrow">Catalog</p>
          <h1 className="mt-3 text-4xl font-bold tracking-[-0.04em] sm:text-6xl">Find your <span className="hl">next</span> program.</h1>
          <p className="mt-4 max-w-xl text-ink-soft">Workshops, faculty development programs and self-paced courses from CodeSprint Labs.</p>
          <form className="mt-8 flex max-w-xl gap-2 rounded-full border border-black/15 bg-card p-1.5 shadow-[var(--shadow-soft)]">
            {type && <input type="hidden" name="type" value={type} />}
            <div className="flex flex-1 items-center gap-2 px-3">
              <Search className="size-4 text-muted" />
              <input className="w-full bg-transparent py-2.5 text-sm text-ink outline-none placeholder:text-muted" name="q"
                placeholder="Search e.g. Python, AI, React…" defaultValue={q} />
            </div>
            <button className="btn-primary">Search</button>
          </form>
        </div>
      </section>

      <div className="container-x pt-6 pb-16">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {TYPES.map((t) => (
              <Link key={t.v} href={{ pathname: "/programs", query: { ...(t.v && { type: t.v }), ...(q && { q }) } }}
                className={cn("btn btn-sm rounded-full px-4",
                  type === t.v ? "bg-ink text-[#f5f4ef]" : "border border-black/15 bg-card text-ink-soft hover:border-ink hover:text-ink")}>
                <t.icon className="size-3.5" />{t.l}
              </Link>
            ))}
          </div>
          <p className="font-mono text-xs tracking-wider text-muted uppercase">{programs.length} program{programs.length === 1 ? "" : "s"}{q && <> for “<b className="text-ink">{q}</b>”</>}</p>
        </div>
        {programs.length === 0 ? (
          <EmptyState icon={Search} title="No programs found" body="Try another filter or search term, or check back soon." action={{ href: "/programs", label: "Clear filters" }} />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {programs.map((p) => <ProgramCard key={p.slug} p={p} />)}
          </div>
        )}
      </div>
    </>
  );
}
