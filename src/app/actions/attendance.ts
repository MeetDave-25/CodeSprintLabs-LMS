"use server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireProgramAccess, requireUser } from "@/lib/auth";
import { recordAttendance, verifyToken } from "@/lib/attendance";
import { syncCompletion } from "@/lib/progress";

const s = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();

async function sessionAccess(sessionId: string) {
  const session = await db.classSession.findUnique({ where: { id: sessionId } });
  if (!session) throw new Error("Session not found");
  await requireProgramAccess(session.programId);
  return session;
}

const refresh = (programId: string) => revalidatePath(`/admin/programs/${programId}/attendance`);

export async function createSession(fd: FormData) {
  const programId = s(fd, "programId");
  await requireProgramAccess(programId);
  const count = await db.classSession.count({ where: { programId } });
  const title = s(fd, "title") || `Session ${count + 1}`;
  const when = s(fd, "startsAt");
  await db.classSession.create({
    data: { programId, title: title.slice(0, 120), startsAt: when ? new Date(when) : new Date(), open: fd.get("open") === "on" },
  });
  refresh(programId);
}

export async function toggleSessionOpen(fd: FormData) {
  const session = await sessionAccess(s(fd, "sessionId"));
  await db.classSession.update({ where: { id: session.id }, data: { open: !session.open } });
  refresh(session.programId);
  revalidatePath(`/present/attendance/${session.id}`);
}

export async function deleteSession(fd: FormData) {
  const session = await sessionAccess(s(fd, "sessionId"));
  await db.classSession.delete({ where: { id: session.id } });
  refresh(session.programId);
}

/** Staff marks/unmarks a learner by hand (late arrivals, phone trouble). */
export async function toggleAttendance(fd: FormData) {
  const session = await sessionAccess(s(fd, "sessionId"));
  const userId = s(fd, "userId");
  const existing = await db.attendance.findUnique({ where: { sessionId_userId: { sessionId: session.id, userId } } });
  if (existing) await db.attendance.delete({ where: { id: existing.id } });
  else await recordAttendance(session.id, userId, session.programId, "MANUAL");
  refresh(session.programId);
}

export type CheckInState = { ok?: boolean; already?: boolean; error?: string; session?: string; program?: string } | undefined;

/** Student check-in from the scanned QR. */
export async function checkIn(_: CheckInState, fd: FormData): Promise<CheckInState> {
  const user = await requireUser();
  const sessionId = s(fd, "sessionId");
  const token = s(fd, "token");
  const session = await db.classSession.findUnique({
    where: { id: sessionId },
    include: { program: { select: { id: true, title: true } } },
  });
  if (!session) return { error: "This check-in link is not valid." };
  if (!session.open) return { error: "Check-in for this session is closed. Ask your instructor." };
  if (!verifyToken(session.id, token)) return { error: "This QR code has expired. Scan the code on the screen again." };

  const enrollment = await db.enrollment.findUnique({
    where: { userId_programId: { userId: user.id, programId: session.programId } },
  });
  if (!enrollment || (enrollment.status !== "ACTIVE" && enrollment.status !== "COMPLETED")) {
    return { error: `You're not enrolled in "${session.program.title}". Join the program first, then scan again.` };
  }
  const created = await recordAttendance(session.id, user.id, session.programId, "QR");
  revalidatePath("/dashboard");
  return { ok: true, already: !created, session: session.title, program: session.program.title };
}

export async function setMinAttendance(fd: FormData) {
  const programId = s(fd, "programId");
  await requireProgramAccess(programId);
  const pct = Math.min(100, Math.max(0, parseInt(s(fd, "minAttendance"), 10) || 0));
  await db.program.update({ where: { id: programId }, data: { minAttendance: pct } });
  // a lower bar can unlock certificates for learners who already finished everything else
  const active = await db.enrollment.findMany({ where: { programId, status: "ACTIVE" }, select: { userId: true } });
  for (const e of active) await syncCompletion(e.userId, programId);
  refresh(programId);
}
