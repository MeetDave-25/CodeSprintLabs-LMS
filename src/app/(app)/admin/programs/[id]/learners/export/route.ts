import { requireProgramAccess } from "@/lib/auth";
import { programReport } from "@/lib/report";
import { formatDate } from "@/lib/utils";
import { csvResponse } from "@/lib/csv";

export async function GET(_req: Request, ctx: RouteContext<"/admin/programs/[id]/learners/export">) {
  const { id } = await ctx.params;
  const { program } = await requireProgramAccess(id);
  const { rows, lessonTotal, quizzes } = await programReport(id);

  const header = ["Name", "Email", "Role", "Institution", "Phone", "Status", "Enrolled on",
    `Lessons done (of ${lessonTotal})`, ...quizzes.map((q) => `${q.title} (best %)`), "Certificate code"];
  const lines = rows.map((r) => [
    r.user.name, r.user.email, r.user.role, r.user.institution, r.user.phone, r.enrollment.status,
    formatDate(r.enrollment.createdAt), r.lessonsDone, ...r.scores, r.certificate,
  ]);
  return csvResponse([header, ...lines], `${program.slug}-learners.csv`);
}
