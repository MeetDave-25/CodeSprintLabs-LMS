import "server-only";
import { db } from "@/lib/db";

/** Learners × sessions register for one program. */
export async function attendanceRegister(programId: string) {
  const [sessions, enrollments] = await Promise.all([
    db.classSession.findMany({
      where: { programId },
      orderBy: { startsAt: "asc" },
      include: { attendance: { select: { userId: true, method: true } } },
    }),
    db.enrollment.findMany({
      where: { programId, status: { in: ["ACTIVE", "COMPLETED"] } },
      orderBy: { user: { name: "asc" } },
      select: { user: { select: { id: true, name: true, email: true, institution: true } } },
    }),
  ]);
  const marks = sessions.map((s) => new Map(s.attendance.map((a) => [a.userId, a.method])));
  const rows = enrollments.map(({ user }) => {
    const cells = marks.map((m) => m.get(user.id) ?? null);
    const attended = cells.filter(Boolean).length;
    return { user, cells, attended, percent: sessions.length ? Math.round((attended / sessions.length) * 100) : 0 };
  });
  return { sessions, rows };
}
