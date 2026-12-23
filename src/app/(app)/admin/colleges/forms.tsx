"use client";
import { useActionState, useEffect, useRef } from "react";
import { assignCoordinator, createCollege } from "@/app/actions/college";
import { SubmitButton } from "@/components/submit-button";
import { FormError, FormSuccess } from "@/components/ui";

export function NewCollegeForm() {
  const [state, action] = useActionState(createCollege, undefined);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state?.message) ref.current?.reset(); }, [state]);
  return (
    <form ref={ref} action={action} className="card space-y-3 p-5">
      <h2 className="font-semibold">Add a partner college</h2>
      <div><label className="label" htmlFor="name">Name</label><input id="name" name="name" className="input" required placeholder="L.D. College of Engineering" /></div>
      <div><label className="label" htmlFor="city">City <span className="text-muted">(optional)</span></label><input id="city" name="city" className="input" placeholder="Ahmedabad" /></div>
      <FormError message={state?.error} />
      <FormSuccess message={state?.message} />
      <SubmitButton className="btn-primary w-full" pendingText="Adding…">Add college</SubmitButton>
      <p className="hint">Learners pick their college at sign-up. Existing learners who typed this exact name are linked automatically.</p>
    </form>
  );
}

export function AssignCoordinatorForm({ collegeId }: { collegeId: string }) {
  const [state, action] = useActionState(assignCoordinator, undefined);
  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="collegeId" value={collegeId} />
      <div className="flex gap-2">
        <input name="email" type="email" required className="input h-9 py-1 text-sm" placeholder="TPO / HOD email" aria-label="Coordinator email" />
        <SubmitButton className="btn-ghost btn-sm shrink-0" pendingText="…">Make coordinator</SubmitButton>
      </div>
      <FormError message={state?.error} />
      <FormSuccess message={state?.message} />
    </form>
  );
}
