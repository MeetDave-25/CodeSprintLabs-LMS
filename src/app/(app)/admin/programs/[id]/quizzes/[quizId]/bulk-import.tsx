"use client";
import { useActionState, useState } from "react";
import { importQuestions } from "@/app/actions/admin";
import { FormError, FormSuccess } from "@/components/ui";

const EXAMPLE = `Q: Which keyword declares a constant in JavaScript?
- var
* const
- let
E: const creates a binding that cannot be reassigned.

Q: Which of these are Python data types? (select all)
* list
* dict
- array
P: 2

Q: HTML is a programming language.
- True
* False`;

export function BulkImport({ quizId }: { quizId: string }) {
  const [state, action, pending] = useActionState(importQuestions, undefined);
  const [bulk, setBulk] = useState("");
  const [seenImport, setSeenImport] = useState(state);
  if (state !== seenImport) {
    setSeenImport(state);
    if (state?.message) setBulk(""); // imported: empty the box
  }

  return (
    <div className="space-y-5">
      <form action={action} className="space-y-3">
        <input type="hidden" name="quizId" value={quizId} />
        <p className="text-sm text-ink-soft">
          One question per block, separated by a blank line. Start options with <code className="rounded bg-brand-soft px-1 font-mono">-</code> and
          mark correct ones with <code className="rounded bg-brand-soft px-1 font-mono">*</code>. Optional <code className="font-mono">E:</code> explanation
          and <code className="font-mono">P:</code> points.
        </p>
        <textarea name="bulk" rows={12} className="input font-mono text-[13px]" placeholder={EXAMPLE} required
          value={bulk} onChange={(e) => setBulk(e.target.value)} />
        <FormError message={state?.error} />
        <FormSuccess message={state?.message} />
        <button className="btn-primary btn-sm" disabled={pending}>{pending ? "Importing…" : "Import questions"}</button>
      </form>
    </div>
  );
}
