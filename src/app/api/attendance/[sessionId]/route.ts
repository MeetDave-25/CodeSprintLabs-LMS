import { db } from "@/lib/db";
import { getUser, isStaff } from "@/lib/auth";
import { currentToken } from "@/lib/attendance";

/** Projector QR feed: current token + live head-count. Staff of the program only. */
export async function GET(_req: Request, ctx: RouteContext<"/api/attendance/[sessionId]">) {
  const { sessionId } = await ctx.params;
  const user = await getUser();
  if (!user || !isStaff(user.role)) return Response.json({ error: "forbidden" }, { status: 403 });

  const session = await db.classSession.findUnique({
    where: { id: sessionId },
    include: { program: { select: { instructorId: true, _count: { select: { enrollments: { where: { status: { in: ["ACTIVE", "COMPLETED"] } } } } } } } },
  });
  if (!session) return Response.json({ error: "not found" }, { status: 404 });
  if (user.role !== "ADMIN" && session.program.instructorId !== user.id) return Response.json({ error: "forbidden" }, { status: 403 });

  const [count, recent] = await Promise.all([
    db.attendance.count({ where: { sessionId } }),
    db.attendance.findMany({ where: { sessionId }, orderBy: { markedAt: "desc" }, take: 8, select: { id: true, user: { select: { name: true } } } }),
  ]);
  const { token, rotatesInMs } = currentToken(sessionId);
  return Response.json({
    open: session.open,
    token: session.open ? token : null,
    rotatesInMs,
    count,
    enrolled: session.program._count.enrollments,
    recent: recent.map((r) => ({ id: r.id, name: r.user.name })),
  });
}
