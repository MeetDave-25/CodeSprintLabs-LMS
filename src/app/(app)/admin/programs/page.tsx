import Link from "next/link";
import { db } from "@/lib/db";
import { programScope, requireStaff } from "@/lib/auth";
import { togglePublish } from "@/app/actions/admin";
import { EmptyState, PageHeader } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { PROGRAM_TYPE_LABEL, formatDate } from "@/lib/utils";
import { Layers, Pencil, Plus } from "lucide-react";
import { TYPE_META } from "@/components/visuals";

export const metadata = { title: "Programs" };

export default async function AdminPrograms() {
  const user = await requireStaff();
  const programs = await db.program.findMany({
    where: programScope(user),
    orderBy: { createdAt: "desc" },
    include: {
      instructor: { select: { name: true } },
      _count: { select: { modules: true, quizzes: true, enrollments: true } },
    },
  });

  return (
    <>
      <PageHeader icon={Layers} eyebrow="Admin" title="Programs" description="Workshops, FDPs and courses. Add resources, quizzes and manage learners."
        actions={<Link href="/admin/programs/new" className="btn-primary"><Plus className="size-4" />New program</Link>} />
      {programs.length === 0 ? (
        <EmptyState title="No programs yet" body="Create a workshop, FDP or course to start adding resources."
          action={{ href: "/admin/programs/new", label: "Create program" }} />
      ) : (
        <div className="card overflow-x-auto">
          <table className="table table-cards">
            <thead><tr><th>Program</th><th>Type</th><th>Content</th><th>Learners</th><th>Status</th><th /></tr></thead>
            <tbody>
              {programs.map((p) => (
                <tr key={p.id}>
                  <td>
                    <div className="flex items-center gap-3">
                    {(() => { const M = TYPE_META[p.type]; return <span className={`icon-tile size-10 ${M.tile}`}><M.icon className="size-5" /></span>; })()}
                    <div>
                    <Link href={`/admin/programs/${p.id}/content`} className="font-semibold hover:text-brand">{p.title}</Link>
                    <p className="text-xs text-muted">
                      {[p.instructor?.name, p.startDate && formatDate(p.startDate)].filter(Boolean).join(" · ") || `/${p.slug}`}
                    </p>
                    </div>
                    </div>
                  </td>
                  <td><span className="badge-brand">{PROGRAM_TYPE_LABEL[p.type]}</span></td>
                  <td className="text-ink-soft">{p._count.modules} module{p._count.modules === 1 ? "" : "s"} · {p._count.quizzes} quiz{p._count.quizzes === 1 ? "" : "zes"}</td>
                  <td>{p._count.enrollments}</td>
                  <td>
                    <form action={togglePublish}>
                      <input type="hidden" name="id" value={p.id} />
                      <SubmitButton className={p.published ? "badge-ok cursor-pointer" : "badge-muted cursor-pointer"} pendingText="…"
                        title={p.published ? "Click to unpublish" : "Click to publish"}>
                        {p.published ? "● Published" : "○ Draft"}
                      </SubmitButton>
                    </form>
                  </td>
                  <td className="text-right whitespace-nowrap">
                    <Link href={`/admin/programs/${p.id}/content`} className="btn-ghost btn-sm"><Pencil className="size-3.5" />Manage</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
