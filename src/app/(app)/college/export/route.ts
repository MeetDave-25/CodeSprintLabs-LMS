import type { NextRequest } from "next/server";
import { requireCollegeAccess } from "@/lib/auth";
import { collegeReport } from "@/lib/college-report";
import { csvResponse } from "@/lib/csv";
import { formatDate, slugify } from "@/lib/utils";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const { collegeId } = await requireCollegeAccess(sp.get("id") ?? undefined);
  const report = await collegeReport(collegeId);
  if (!report) return new Response("Not found", { status: 404 });
  const program = sp.get("program");
  const rows = program ? report.rows.filter((r) => r.program.id === program) : report.rows;

  const header = ["Name", "Email", "Role", "Program", "Status", "Enrolled on", "Lessons done", "Progress %", "Avg best quiz %", "Attendance %", "Certificate"];
  const lines = rows.map((r) => [
    r.user.name, r.user.email, r.user.role, r.program.title, r.status, formatDate(r.enrolledAt),
    `${r.lessonsDone}/${r.lessonsTotal}`, r.progress, r.bestQuiz ?? "", r.attendance ?? "", r.certificate ?? "",
  ]);
  return csvResponse([header, ...lines], `${slugify(report.college.name)}-report.csv`);
}
