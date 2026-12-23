"use client";
import { useActionState } from "react";
import { enrollByEmail } from "@/app/actions/admin";
import { FormError, FormSuccess } from "@/components/ui";

export function EnrollByEmail({ programId }: { programId: string }) {
  const [state, action, pending] = useActionState(enrollByEmail, undefined);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="programId" value={programId} />
      <textarea name="emails" rows={4} className="input text-[13px]" placeholder={"a@college.edu\nb@college.edu"} required />
      <FormError message={state?.error} />
      <FormSuccess message={state?.message} />
      <button className="btn-primary btn-sm w-full" disabled={pending}>{pending ? "Enrolling…" : "Enroll"}</button>
    </form>
  );
}
