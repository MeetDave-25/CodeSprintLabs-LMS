import { requireProgramAccess } from "@/lib/auth";
import { attendanceRegister } from "@/lib/attendance-report";
import { csvResponse } from "@/lib/csv";
import { formatDate } from "@/lib/utils";

export async function GET(_req: Request, ctx: RouteContext<"/admin/programs/[id]/attendance/export">) {
  const { id } = await ctx.params;
  const { program } = await requireProgramAccess(id);
  const { sessions, rows } = await attendanceRegister(id);
  const header = ["Name", "Email", "Institution", ...sessions.map((s) => `${s.title} (${formatDate(s.startsAt)})`), "Attended", "Attendance %"];
  const lines = rows.map((r) => [
    r.user.name, r.user.email, r.user.institution,
    ...r.cells.map((c) => (c ? (c === "MANUAL" ? "P (manual)" : "P") : "A")),
    `${r.attended}/${sessions.length}`, r.percent,
  ]);
  return csvResponse([header, ...lines], `${program.slug}-attendance.csv`);
}
