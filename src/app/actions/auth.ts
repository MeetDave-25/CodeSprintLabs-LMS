"use server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { createSession, deleteSession } from "@/lib/session";
import { needsPassword, readSetupToken } from "@/lib/bridge";

export type AuthState = { error?: string; fields?: Record<string, string> } | undefined;

const RegisterSchema = z.object({
  name: z.string().trim().min(2, "Please enter your full name."),
  email: z.email("Enter a valid email address.").trim().toLowerCase(),
  password: z.string().min(8, "Password must be at least 8 characters."),
  role: z.enum(["STUDENT", "FACULTY"]),
  institution: z.string().trim().max(120).optional(),
  collegeId: z.string().trim().max(40).optional(),
  phone: z.string().trim().max(20).optional(),
});

function safeNext(next: FormDataEntryValue | null) {
  const n = typeof next === "string" ? next : "";
  return n.startsWith("/") && !n.startsWith("//") && !n.startsWith("/\\") ? n : "/dashboard";
}

export async function register(_: AuthState, formData: FormData): Promise<AuthState> {
  const raw = Object.fromEntries(formData) as Record<string, string>;
  const parsed = RegisterSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the form.", fields: raw };
  }
  const { name, email, password, role, institution, phone, collegeId } = parsed.data;
  const college = collegeId ? await db.college.findUnique({ where: { id: collegeId } }) : null;

  const exists = await db.user.findUnique({ where: { email } });
  if (exists && needsPassword(exists.passwordHash)) {
    return { error: "Your account is ready. Open the link we sent you to set your password.", fields: raw };
  }
  if (exists) return { error: "An account with this email already exists. Sign in instead.", fields: raw };

  // The very first account becomes the admin, so a fresh install can be set up.
  const isFirst = (await db.user.count()) === 0;
  const user = await db.user.create({
    data: {
      name,
      email,
      role: isFirst ? "ADMIN" : role,
      institution: college?.name ?? (institution || null),
      collegeId: college?.id ?? null,
      phone: phone || null,
      passwordHash: await bcrypt.hash(password, 10),
    },
  });
  await createSession({ userId: user.id, role: user.role, name: user.name });
  redirect(user.role === "ADMIN" ? "/admin" : safeNext(formData.get("next")));
}

export async function login(_: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const user = email ? await db.user.findUnique({ where: { email } }) : null;
  const ok = user ? await bcrypt.compare(password, user.passwordHash) : false;
  if (!user || !ok) return { error: "Email or password is incorrect.", fields: { email } };

  await createSession({ userId: user.id, role: user.role, name: user.name });
  const next = safeNext(formData.get("next"));
  if (next === "/dashboard" && (user.role === "ADMIN" || user.role === "INSTRUCTOR")) redirect("/admin");
  if (next === "/dashboard" && user.role === "COORDINATOR") redirect("/college");
  redirect(next);
}

/** First password for an account the main website created (one-time link, see lib/bridge). */
export async function setPassword(_: AuthState, formData: FormData): Promise<AuthState> {
  const password = String(formData.get("password") ?? "");
  if (password.length < 8) return { error: "Password must be at least 8 characters." };
  if (password !== String(formData.get("confirm") ?? "")) return { error: "The two passwords are not the same." };

  const link = await readSetupToken(String(formData.get("token") ?? ""));
  const user = link ? await db.user.findUnique({ where: { id: link.userId } }) : null;
  const expired = { error: "This link doesn't work any more. Ask the CodeSprint Labs team for a new one." };
  if (!link || !user || !link.matches(user.passwordHash)) return expired;
  // Matching on the old value keeps the link one-time even if it is submitted twice at once.
  const { count } = await db.user.updateMany({
    where: { id: user.id, passwordHash: user.passwordHash },
    data: { passwordHash: await bcrypt.hash(password, 10) },
  });
  if (count !== 1) return expired;
  await createSession({ userId: user.id, role: user.role, name: user.name });
  redirect(link.slug ? `/learn/${encodeURIComponent(link.slug)}` : "/dashboard");
}

export async function logout() {
  await deleteSession();
  redirect("/");
}
