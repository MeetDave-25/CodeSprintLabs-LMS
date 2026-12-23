"use client";
import { useActionState } from "react";
import { saveQuiz } from "@/app/actions/admin";
import { FormError, FormSuccess } from "@/components/ui";

type QuizValues = {
  id: string; title: string; description: string; timeLimitMin: number | null; maxAttempts: number;
  passPercent: number; shuffle: boolean; showAnswers: boolean; published: boolean;
};

export function QuizSettingsForm({ programId, quiz }: { programId?: string; quiz?: QuizValues }) {
  const [state, action, pending] = useActionState(saveQuiz, undefined);
  return (
    <form action={action} className="space-y-3">
      {quiz && <input type="hidden" name="id" value={quiz.id} />}
      {programId && <input type="hidden" name="programId" value={programId} />}
      <div>
        <label className="label">Title</label>
        <input name="title" className="input" required defaultValue={quiz?.title} placeholder="Day 1 Assessment" />
      </div>
      <div>
        <label className="label">Instructions <span className="text-muted">(optional)</span></label>
        <textarea name="description" rows={2} className="input" defaultValue={quiz?.description} />
      </div>
      <div className="grid grid-cols-3 gap-3">
        <div>
          <label className="label">Minutes</label>
          <input name="timeLimitMin" type="number" min={0} className="input" defaultValue={quiz?.timeLimitMin ?? ""} placeholder="∞" />
        </div>
        <div>
          <label className="label">Attempts</label>
          <input name="maxAttempts" type="number" min={0} className="input" defaultValue={quiz?.maxAttempts ?? 2} />
        </div>
        <div>
          <label className="label">Pass %</label>
          <input name="passPercent" type="number" min={0} max={100} className="input" defaultValue={quiz?.passPercent ?? 50} />
        </div>
      </div>
      <p className="hint -mt-1">Leave minutes empty for no time limit. Attempts 0 = unlimited.</p>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="shuffle" defaultChecked={quiz?.shuffle ?? true} className="size-4 accent-[var(--color-brand)]" /> Shuffle question order
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="showAnswers" defaultChecked={quiz?.showAnswers ?? true} className="size-4 accent-[var(--color-brand)]" /> Show correct answers after submit
      </label>
      {quiz && (
        <label className="flex items-center gap-2 text-sm font-medium">
          <input type="checkbox" name="published" defaultChecked={quiz.published} className="size-4 accent-[var(--color-brand)]" /> Published (learners can take it)
        </label>
      )}
      <FormError message={state?.error} />
      <FormSuccess message={state?.message} />
      <button className="btn-primary w-full" disabled={pending}>{pending ? "Saving…" : quiz ? "Save settings" : "Create quiz & add questions →"}</button>
    </form>
  );
}
