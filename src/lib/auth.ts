import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { readSession } from "@/lib/session";
import type { Role } from "@/generated/prisma/enums";

/** Current user (fresh from DB, so role changes apply immediately). */
export const getUser = cache(async () => {
  const session = await readSession();
  if (!session) return null;
  return db.user.findUnique({
    where: { id: session.userId },
    select: { id: true, name: true, email: true, role: true, institution: true, collegeId: true },
  });
});

export type CurrentUser = NonNullable<Awaited<ReturnType<typeof getUser>>>;

export async function requireUser() {
  const user = await getUser();
  if (!user) redirect("/login");
  return user;
}

export const STAFF_ROLES: Role[] = ["ADMIN", "INSTRUCTOR"];

export function isStaff(role: Role) {
  return STAFF_ROLES.includes(role);
}

export async function requireStaff() {
  const user = await requireUser();
  if (!isStaff(user.role)) redirect("/dashboard");
  return user;
}

export async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== "ADMIN") redirect("/admin");
  return user;
}

/** Admins manage every program; instructors only the ones assigned to them. */
export async function requireProgramAccess(programId: string) {
  const user = await requireStaff();
  const program = await db.program.findUnique({ where: { id: programId } });
  if (!program) redirect("/admin/programs");
  if (user.role !== "ADMIN" && program.instructorId !== user.id) redirect("/admin/programs");
  return { user, program };
}

export function programScope(user: CurrentUser) {
  return user.role === "ADMIN" ? {} : { instructorId: user.id };
}

/**
 * College reports: coordinators see their own college; admins can open any college.
 * Returns the college id to report on, or redirects.
 */
export async function requireCollegeAccess(requestedId?: string) {
  const user = await requireUser();
  if (user.role === "ADMIN") {
    const id = requestedId ?? (await db.college.findFirst({ orderBy: { name: "asc" }, select: { id: true } }))?.id;
    if (!id) redirect("/admin/colleges");
    return { user, collegeId: id };
  }
  if (user.role === "COORDINATOR" && user.collegeId) return { user, collegeId: user.collegeId };
  redirect("/dashboard");
}
