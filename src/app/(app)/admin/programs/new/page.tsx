import { db } from "@/lib/db";
import { requireStaff } from "@/lib/auth";
import { PageHeader } from "@/components/ui";
import { PlusCircle } from "lucide-react";
import { ProgramForm } from "../program-form";

export const metadata = { title: "New program" };

export default async function NewProgram() {
  const user = await requireStaff();
  const instructors = user.role === "ADMIN"
    ? await db.user.findMany({ where: { role: { in: ["INSTRUCTOR", "ADMIN"] } }, select: { id: true, name: true }, orderBy: { name: "asc" } })
    : null;
  return (
    <div className="max-w-4xl">
      <PageHeader icon={PlusCircle} eyebrow="Programs" title="New program" description="Set up the basics. You'll add modules, resources and quizzes next." />
      <ProgramForm instructors={instructors} />
    </div>
  );
}
