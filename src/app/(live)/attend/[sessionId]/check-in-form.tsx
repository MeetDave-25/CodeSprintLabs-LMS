"use client";
import Link from "next/link";
import { useActionState } from "react";
import { CheckCircle2, ScanLine, XCircle } from "lucide-react";
import { checkIn } from "@/app/actions/attendance";
import { SubmitButton } from "@/components/submit-button";

export function CheckInForm({ sessionId, token, programSlug }: { sessionId: string; token: string; programSlug: string }) {
  const [state, action] = useActionState(checkIn, undefined);

  if (state?.ok) {
    return (
      <div className="mt-5 animate-fade-up rounded-2xl bg-lime p-5 text-ink">
        <CheckCircle2 className="size-8" />
        <p className="mt-3 text-2xl font-bold tracking-[-0.03em]">
          {state.already ? "Already marked." : <>You&apos;re <span className="serif-italic font-normal">present.</span></>}
        </p>
        <p className="mt-1 text-sm text-ink/70">{state.session} · {state.program}</p>
        <Link href={`/learn/${programSlug}`} className="btn-primary mt-5 w-full">Open program resources</Link>
      </div>
    );
  }

  return (
    <form action={action} className="mt-5 space-y-3">
      <input type="hidden" name="sessionId" value={sessionId} />
      <input type="hidden" name="token" value={token} />
      {state?.error && (
        <p className="flex gap-2 rounded-xl border border-bad/20 bg-bad-soft px-3.5 py-3 text-sm text-bad">
          <XCircle className="size-4 shrink-0" />{state.error}
        </p>
      )}
      <SubmitButton className="btn-primary btn-lg w-full" pendingText="Checking in…">
        <ScanLine className="size-4" />Mark me present
      </SubmitButton>
    </form>
  );
}
