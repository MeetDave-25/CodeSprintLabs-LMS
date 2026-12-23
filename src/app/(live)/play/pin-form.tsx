"use client";
import { useActionState } from "react";
import { ArrowRight } from "lucide-react";
import { goToGame } from "@/app/actions/live";
import { SubmitButton } from "@/components/submit-button";
import { FormError } from "@/components/ui";

export function PinForm() {
  const [state, action] = useActionState(goToGame, undefined);
  return (
    <form action={action} className="mt-8 space-y-3">
      <input name="pin" inputMode="numeric" autoComplete="off" maxLength={7} required autoFocus
        className="input h-16 text-center font-mono text-3xl tracking-[0.3em]" placeholder="000000" aria-label="Game PIN" />
      <FormError message={state?.error} />
      <SubmitButton className="btn-primary btn-lg w-full" pendingText="Finding game…">
        Join game <span className="btn-dot"><ArrowRight className="size-3.5" /></span>
      </SubmitButton>
    </form>
  );
}
