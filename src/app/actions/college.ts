"use server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

export type CollegeFormState = { error?: string; message?: string } | undefined;

const s = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const refresh = () => { revalidatePath("/admin/colleges"); revalidatePath("/admin/users"); };

export async function createCollege(_: CollegeFormState, fd: FormData): Promise<CollegeFormState> {
  await requireAdmin();
  const name = s(fd, "name").replace(/\s+/g, " ").slice(0, 160);
  if (name.length < 3) return { error: "Enter the college's full name." };
  const exists = await db.college.findFirst({ where: { name: { equals: name, mode: "insensitive" } } });
  if (exists) return { error: "That college is already listed." };
  const college = await db.college.create({ data: { name, city: s(fd, "city").slice(0, 80) || null } });
  // link existing learners who typed exactly this name at sign-up
  const linked = await db.user.updateMany({
    where: { collegeId: null, institution: { equals: name, mode: "insensitive" } },
    data: { collegeId: college.id, institution: college.name },
  });
  refresh();
  return { message: linked.count ? `Added. ${linked.count} existing learner(s) linked by name.` : "College added." };
}

export async function deleteCollege(fd: FormData) {
  await requireAdmin();
  const id = s(fd, "id");
  // coordinators of a removed college go back to faculty
  await db.user.updateMany({ where: { collegeId: id, role: "COORDINATOR" }, data: { role: "FACULTY" } });
  await db.college.delete({ where: { id } });
  refresh();
}

export async function assignCoordinator(_: CollegeFormState, fd: FormData): Promise<CollegeFormState> {
  await requireAdmin();
  const collegeId = s(fd, "collegeId");
  const email = s(fd, "email").toLowerCase();
  const user = await db.user.findUnique({ where: { email } });
  if (!user) return { error: "No account with that email. Ask them to sign up first." };
  if (user.role === "ADMIN" || user.role === "INSTRUCTOR") return { error: "Staff accounts can't be coordinators." };
  const college = await db.college.findUnique({ where: { id: collegeId } });
  if (!college) return { error: "College not found." };
  await db.user.update({ where: { id: user.id }, data: { role: "COORDINATOR", collegeId, institution: college.name } });
  refresh();
  return { message: `${user.name} is now the coordinator for ${college.name}.` };
}

export async function removeCoordinator(fd: FormData) {
  await requireAdmin();
  await db.user.updateMany({ where: { id: s(fd, "userId"), role: "COORDINATOR" }, data: { role: "FACULTY" } });
  refresh();
}
