import { db } from "@/lib/db";
import { requireProgramAccess } from "@/lib/auth";
import { deleteProgram } from "@/app/actions/admin";
import { SubmitButton } from "@/components/submit-button";
import { toDateInput } from "@/lib/utils";
import { ProgramForm } from "../program-form";

export const metadata = { title: "Program settings" };

export default async function ProgramSettings(props: PageProps<"/admin/programs/[id]">) {
  const { id } = await props.params;
  const { program, user } = await requireProgramAccess(id);
  const instructors = user.role === "ADMIN"
    ? await db.user.findMany({ where: { role: { in: ["INSTRUCTOR", "ADMIN"] } }, select: { id: true, name: true }, orderBy: { name: "asc" } })
    : null;

  return (
    <div className="max-w-4xl space-y-8">
      <ProgramForm instructors={instructors}
        initial={{ ...program, startDate: toDateInput(program.startDate), endDate: toDateInput(program.endDate) }} />
      {user.role === "ADMIN" && (
        <section className="card border-bad/30 p-6">
          <h2 className="font-semibold text-bad">Delete program</h2>
          <p className="mt-1 text-sm text-ink-soft">Removes all modules, lessons, quizzes, enrollments, results and certificates for this program. This cannot be undone.</p>
          <form action={deleteProgram} className="mt-4">
            <input type="hidden" name="id" value={program.id} />
            <SubmitButton className="btn-danger" pendingText="Deleting…" confirm={`Delete "${program.title}" and all its data?`}>Delete program</SubmitButton>
          </form>
        </section>
      )}
    </div>
  );
}
