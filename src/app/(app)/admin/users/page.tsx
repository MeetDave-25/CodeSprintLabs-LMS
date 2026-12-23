import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { setUserRole } from "@/app/actions/admin";
import { PageHeader } from "@/components/ui";
import { Users } from "lucide-react";
import { SubmitButton } from "@/components/submit-button";
import { ROLE_LABEL, formatDate } from "@/lib/utils";
import { Avatar } from "@/components/visuals";
import type { Prisma } from "@/generated/prisma/client";

export const metadata = { title: "Users" };

const ROLES = ["STUDENT", "FACULTY", "INSTRUCTOR", "COORDINATOR", "ADMIN"] as const;

export default async function UsersPage(props: PageProps<"/admin/users">) {
  const me = await requireAdmin();
  const sp = await props.searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const role = typeof sp.role === "string" && (ROLES as readonly string[]).includes(sp.role) ? (sp.role as (typeof ROLES)[number]) : undefined;

  const where: Prisma.UserWhereInput = {};
  if (role) where.role = role;
  if (q) where.OR = [
    { name: { contains: q, mode: "insensitive" } },
    { email: { contains: q, mode: "insensitive" } },
    { institution: { contains: q, mode: "insensitive" } },
  ];

  const [users, counts, colleges] = await Promise.all([
    db.user.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 200,
      include: { _count: { select: { enrollments: true, certificates: true } } },
    }),
    db.user.groupBy({ by: ["role"], _count: true }),
    db.college.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);

  return (
    <>
      <PageHeader icon={Users} eyebrow="Admin" title="Users"
        description="Students and faculty register themselves. Promote trainers to Instructor, and college TPOs / HODs to College coordinator (pick their college)." />
      <form className="mb-4 flex flex-wrap gap-2">
        <input name="q" defaultValue={q} className="input max-w-xs" placeholder="Search name, email, college…" />
        <select name="role" defaultValue={role ?? ""} className="input w-auto">
          <option value="">All roles</option>
          {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]} ({counts.find((c) => c.role === r)?._count ?? 0})</option>)}
        </select>
        <button className="btn-ghost">Filter</button>
      </form>
      <div className="card overflow-x-auto">
        <table className="table table-cards">
          <thead><tr><th>User</th><th>Institution</th><th>Joined</th><th>Programs</th><th>Role</th></tr></thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td><div className="flex items-center gap-3"><Avatar name={u.name} size="sm" /><div><p className="font-medium">{u.name}</p><p className="text-xs text-muted">{u.email}</p></div></div></td>
                <td className="text-ink-soft">{u.institution ?? "–"}</td>
                <td className="text-ink-soft">{formatDate(u.createdAt)}</td>
                <td>{u._count.enrollments}{u._count.certificates > 0 && ` · 🏅${u._count.certificates}`}</td>
                <td>
                  {u.id === me.id ? (
                    <span className="badge-brand">{ROLE_LABEL[u.role]} (you)</span>
                  ) : (
                    <form action={setUserRole} className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
                      <input type="hidden" name="id" value={u.id} />
                      <select name="role" defaultValue={u.role} className="input min-w-0 py-2 text-xs sm:w-auto sm:py-1" aria-label="Role">
                        {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
                      </select>
                      {colleges.length > 0 && (
                        <select name="collegeId" defaultValue={u.collegeId ?? ""} className="input min-w-0 py-2 text-xs sm:w-auto sm:max-w-40 sm:py-1" aria-label="College">
                          <option value="">No college</option>
                          {colleges.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                        </select>
                      )}
                      <SubmitButton className="btn-ghost btn-sm col-span-2 justify-center" pendingText="Saving…">Save</SubmitButton>
                    </form>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
