import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireProgramAccess } from "@/lib/auth";
import { AttendanceProjector } from "./projector";

export const metadata: Metadata = { title: "Attendance QR" };

export default async function PresentAttendancePage(props: PageProps<"/present/attendance/[sessionId]">) {
  const { sessionId } = await props.params;
  const session = await db.classSession.findUnique({
    where: { id: sessionId },
    include: { program: { select: { id: true, title: true } } },
  });
  if (!session) redirect("/admin");
  await requireProgramAccess(session.programId);
  return (
    <AttendanceProjector
      sessionId={session.id}
      title={session.title}
      program={session.program.title}
      backHref={`/admin/programs/${session.program.id}/attendance`}
    />
  );
}
