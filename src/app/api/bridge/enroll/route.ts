import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { checkWebsiteTicket, needsPassword, signSetupToken, UNSET } from "@/lib/bridge";

const Body = z.object({
  slug: z.string().trim().min(1).max(200),
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().toLowerCase().pipe(z.email()),
  phone: z.string().trim().max(30).optional(),
  organisation: z.string().trim().max(200).optional(),
  faculty: z.boolean(),
});

/**
 * Called by the main website when an admin approves a registration: adds that person to the program.
 * People without an LMS account get one, plus a one-time link to set their own password.
 * Accounts that already have a password are only enrolled: nothing else about them changes.
 */
export async function POST(req: Request) {
  const ticket = await checkWebsiteTicket(req);
  if (ticket === "not-configured") return Response.json({ error: "not-configured" }, { status: 503 });
  if (ticket === "refused") return Response.json({ error: "refused" }, { status: 401 });

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "invalid", field: String(parsed.error.issues[0]?.path[0] ?? "") }, { status: 422 });
  const { slug, name, email, phone, organisation, faculty } = parsed.data;

  const program = await db.program.findUnique({ where: { slug }, select: { id: true, slug: true, published: true } });
  if (!program) return Response.json({ error: "program-not-found" }, { status: 404 });

  const user = await db.user.upsert({
    where: { email },
    update: {},
    create: {
      name,
      email,
      phone: phone || null,
      institution: organisation || null,
      role: faculty ? "FACULTY" : "STUDENT",
      passwordHash: UNSET + randomBytes(24).toString("hex"),
    },
    select: { id: true, passwordHash: true },
  });

  const key = { userId_programId: { userId: user.id, programId: program.id } };
  await db.enrollment.upsert({ where: key, create: { userId: user.id, programId: program.id, status: "ACTIVE" }, update: {} });
  // Let in people who were waiting or turned down; someone who already finished stays finished.
  await db.enrollment.updateMany({
    where: { userId: user.id, programId: program.id, status: { in: ["PENDING", "REJECTED"] } },
    data: { status: "ACTIVE" },
  });
  revalidatePath("/admin", "layout");

  const setupPath = needsPassword(user.passwordHash) ? `/setup?token=${await signSetupToken(user, program.slug)}` : null;
  return Response.json({ ok: true, published: program.published, setupPath }, { headers: { "Cache-Control": "no-store" } });
}
