import { db } from "@/lib/db";
import { requireProgramAccess } from "@/lib/auth";
import { addModule, deleteLesson, deleteModule, moveLesson, moveModule, renameModule } from "@/app/actions/admin";
import { SubmitButton } from "@/components/submit-button";
import { EmptyState } from "@/components/ui";
import { LessonForm } from "./lesson-form";
import { LessonIcon } from "@/components/visuals";
import { Layers, Plus } from "lucide-react";
import { FormButton } from "@/components/submit-button";

export const metadata = { title: "Content" };


function MoveButtons({ id, action, first, last }: { id: string; action: (fd: FormData) => Promise<void>; first: boolean; last: boolean }) {
  return (
    <div className="flex">
      {(["up", "down"] as const).map((dir) => (
        <form key={dir} action={action}>
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="dir" value={dir} />
          <FormButton className="grid size-9 place-items-center rounded-lg text-xs text-muted hover:bg-paper hover:text-ink disabled:opacity-30"
            disabled={dir === "up" ? first : last} aria-label={`Move ${dir}`}>{dir === "up" ? "▲" : "▼"}</FormButton>
        </form>
      ))}
    </div>
  );
}

export default async function ContentPage(props: PageProps<"/admin/programs/[id]/content">) {
  const { id } = await props.params;
  await requireProgramAccess(id);
  const modules = await db.module.findMany({
    where: { programId: id },
    orderBy: { order: "asc" },
    include: { lessons: { orderBy: { order: "asc" } } },
  });

  return (
    <div className="space-y-5">
      <p className="text-sm text-ink-soft">
        Organise resources into modules (e.g. <i>Day 1</i>, <i>Session 2</i>). Each lesson can be a video (YouTube / Drive),
        a PDF or slides link, an external link, or notes written here.
      </p>

      {modules.length === 0 && (
        <EmptyState icon={Layers} title="No modules yet" body="Add your first module below, e.g. “Day 1: Introduction”." />
      )}

      {modules.map((m, mi) => (
        <section key={m.id} className="card overflow-hidden">
          <div className="space-y-2 border-b border-line bg-paper px-3 py-3 sm:flex sm:items-center sm:gap-2 sm:space-y-0 sm:px-4">
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-ink font-mono text-xs font-bold text-lime">{String(mi + 1).padStart(2, "0")}</span>
              <form action={renameModule} className="flex min-w-0 flex-1 items-center gap-2">
                <input type="hidden" name="id" value={m.id} />
                <input name="title" defaultValue={m.title} aria-label="Module title"
                  className="min-w-0 flex-1 rounded-md border border-transparent bg-transparent px-2 py-1 font-semibold hover:border-line focus:border-ink focus:bg-card focus:outline-none" />
                <SubmitButton className="btn-ghost btn-sm shrink-0" pendingText="…">Rename</SubmitButton>
              </form>
            </div>
            <div className="flex items-center justify-end gap-1">
              <MoveButtons id={m.id} action={moveModule} first={mi === 0} last={mi === modules.length - 1} />
              <form action={deleteModule}>
                <input type="hidden" name="id" value={m.id} />
                <SubmitButton className="btn-danger btn-sm" pendingText="…" confirm={`Delete module "${m.title}" and its ${m.lessons.length} lessons?`}>Delete</SubmitButton>
              </form>
            </div>
          </div>

          <ul className="divide-y divide-line">
            {m.lessons.map((l, li) => (
              <li key={l.id}>
                <details className="group">
                  <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3 hover:bg-paper">
                    <LessonIcon type={l.type} size="sm" />
                    <span className="flex-1 text-sm font-medium">{l.title}</span>
                    {l.durationMin && <span className="text-xs text-muted">{l.durationMin} min</span>}
                    <span className="text-xs font-semibold text-brand group-open:hidden">Edit</span>
                    <span className="hidden text-xs font-semibold text-muted group-open:inline">Close</span>
                  </summary>
                  <div className="border-t border-line bg-paper/60 p-4">
                    <LessonForm lesson={l} />
                    <div className="mt-3 flex items-center justify-between border-t border-line pt-3">
                      <MoveButtons id={l.id} action={moveLesson} first={li === 0} last={li === m.lessons.length - 1} />
                      <form action={deleteLesson}>
                        <input type="hidden" name="id" value={l.id} />
                        <SubmitButton className="btn-danger btn-sm" pendingText="…" confirm={`Delete lesson "${l.title}"?`}>Delete lesson</SubmitButton>
                      </form>
                    </div>
                  </div>
                </details>
              </li>
            ))}
            <li>
              <details>
                <summary className="cursor-pointer list-none px-4 py-3 flex items-center gap-2 text-sm font-semibold text-brand hover:bg-paper"><Plus className="size-4" />Add lesson / resource</summary>
                <div className="border-t border-line bg-paper/60 p-4"><LessonForm moduleId={m.id} /></div>
              </details>
            </li>
          </ul>
        </section>
      ))}

      <form action={addModule} className="card flex flex-col gap-2 p-4 sm:flex-row">
        <input type="hidden" name="programId" value={id} />
        <input name="title" className="input" placeholder={`Module ${modules.length + 1} title, e.g. “Day ${modules.length + 1}: …”`} required />
        <SubmitButton className="btn-primary shrink-0" pendingText="Adding…"><Plus className="size-4" />Add module</SubmitButton>
      </form>
    </div>
  );
}
