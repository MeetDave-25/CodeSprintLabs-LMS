import Link from "next/link";
import { BarChart3, Building2, Trash2, UserMinus } from "lucide-react";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { deleteCollege, removeCoordinator } from "@/app/actions/college";
import { EmptyState, PageHeader } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { AssignCoordinatorForm, NewCollegeForm } from "./forms";

export const metadata = { title: "Colleges" };

export default async function CollegesPage() {
  await requireAdmin();
  const colleges = await db.college.findMany({
    orderBy: { name: "asc" },
    include: {
      _count: { select: { users: { where: { role: { in: ["STUDENT", "FACULTY"] } } } } },
      users: { where: { role: "COORDINATOR" }, select: { id: true, name: true, email: true } },
    },
  });
  const certs = await db.certificate.findMany({ where: { user: { collegeId: { not: null } } }, select: { user: { select: { collegeId: true } } } });
  const certsByCollege = new Map<string, number>();
  for (const c of certs) { const id = c.user.collegeId!; certsByCollege.set(id, (certsByCollege.get(id) ?? 0) + 1); }

  return (
    <>
      <PageHeader eyebrow="Admin" title="Partner colleges"
        description="Each college gets a coordinator (TPO / HOD) who sees progress, quiz scores and attendance for their own learners." />
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-4">
          {colleges.length === 0 && <EmptyState icon={Building2} title="No colleges yet" body="Add the colleges you run workshops and FDPs with." />}
          {colleges.map((c) => (
            <section key={c.id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold">{c.name}</h2>
                  <p className="font-mono text-[11px] tracking-wider text-muted uppercase">
                    {c.city ? `${c.city} · ` : ""}{c._count.users} learners · {certsByCollege.get(c.id) ?? 0} certificates
                  </p>
                </div>
                <div className="flex gap-2">
                  <Link href={`/college?id=${c.id}`} className="btn-ghost btn-sm"><BarChart3 className="size-3.5" />Report</Link>
                  <form action={deleteCollege}>
                    <input type="hidden" name="id" value={c.id} />
                    <SubmitButton className="btn-ghost btn-sm text-bad" pendingText="…" confirm={`Remove ${c.name}? Learners stay, but are unlinked from it.`} aria-label="Delete college"><Trash2 className="size-3.5" /></SubmitButton>
                  </form>
                </div>
              </div>
              <div className="mt-4 border-t border-dashed border-black/15 pt-4">
                <p className="label">Coordinators</p>
                {c.users.length === 0 ? <p className="mb-2 text-sm text-muted">None yet.</p> : (
                  <ul className="mb-3 space-y-1.5">
                    {c.users.map((u) => (
                      <li key={u.id} className="flex items-center justify-between gap-2 text-sm">
                        <span><span className="font-medium">{u.name}</span> <span className="text-muted">· {u.email}</span></span>
                        <form action={removeCoordinator}>
                          <input type="hidden" name="userId" value={u.id} />
                          <SubmitButton className="btn-ghost btn-sm" pendingText="…"><UserMinus className="size-3.5" />Remove</SubmitButton>
                        </form>
                      </li>
                    ))}
                  </ul>
                )}
                <AssignCoordinatorForm collegeId={c.id} />
              </div>
            </section>
          ))}
        </div>
        <div className="self-start lg:sticky lg:top-6"><NewCollegeForm /></div>
      </div>
    </>
  );
}
