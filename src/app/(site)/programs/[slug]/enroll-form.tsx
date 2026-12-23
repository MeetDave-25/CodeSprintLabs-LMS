"use client";
import { useActionState } from "react";
import { ArrowRight, KeyRound, ShieldCheck } from "lucide-react";
import { enroll } from "@/app/actions/learn";
import { FormError, FormSuccess } from "@/components/ui";
import type { EnrollMode } from "@/generated/prisma/enums";

export function EnrollForm({ programId, mode, rejected }: { programId: string; mode: EnrollMode; rejected?: boolean }) {
  const [state, action, pending] = useActionState(enroll, undefined);
  if (state?.message) return <FormSuccess message={state.message} />;
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="programId" value={programId} />
      <p className="font-semibold">Join this program</p>
      {rejected && <p className="text-sm text-bad">Your earlier request was not approved. You can request again.</p>}
      {mode === "CODE" && (
        <div>
          <label className="label" htmlFor="accessCode">Access code</label>
          <div className="relative">
            <KeyRound className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
            <input id="accessCode" name="accessCode" className="input pl-9 font-mono tracking-wider uppercase" required
              placeholder="e.g. GECA-2026" />
          </div>
          <p className="hint">Your coordinator shares this code during the session.</p>
        </div>
      )}
      {mode === "APPROVAL" && <p className="flex gap-2 text-sm text-ink-soft"><ShieldCheck className="size-4 shrink-0 text-brand" />Enrollment needs approval from the CodeSprint Labs team.</p>}
      <FormError message={state?.error} />
      <button className="btn-primary w-full" disabled={pending}>
        {pending ? "Please wait…" : mode === "APPROVAL" ? "Request access" : "Enroll now"} {!pending && <ArrowRight className="size-4" />}
      </button>
    </form>
  );
}
