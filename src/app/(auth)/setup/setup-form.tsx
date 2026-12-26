"use client";
import { useActionState } from "react";
import { setPassword } from "@/app/actions/auth";
import { FormError } from "@/components/ui";

export function SetupForm({ token, email }: { token: string; email: string }) {
  const [state, action, pending] = useActionState(setPassword, undefined);
  return (
    <form action={action} className="mt-8 space-y-4">
      <input type="hidden" name="token" value={token} />
      <FormError message={state?.error} />
      <div>
        <label className="label" htmlFor="email">Email</label>
        <input className="input" id="email" type="email" value={email} readOnly autoComplete="username" />
        <p className="hint">Use this email to sign in next time.</p>
      </div>
      <div>
        <label className="label" htmlFor="password">New password</label>
        <input className="input" id="password" name="password" type="password" required minLength={8} autoComplete="new-password" />
        <p className="hint">At least 8 characters.</p>
      </div>
      <div>
        <label className="label" htmlFor="confirm">Type it again</label>
        <input className="input" id="confirm" name="confirm" type="password" required minLength={8} autoComplete="new-password" />
      </div>
      <button className="btn-primary btn-lg w-full" disabled={pending}>{pending ? "Saving…" : "Save and open my program →"}</button>
    </form>
  );
}
