"use client";
import { useActionState } from "react";
import { login } from "@/app/actions/auth";
import { FormError } from "@/components/ui";

export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(login, undefined);
  return (
    <form action={action} className="mt-8 space-y-4">
      <input type="hidden" name="next" value={next} />
      <FormError message={state?.error} />
      <div>
        <label className="label" htmlFor="email">Email</label>
        <input className="input" id="email" name="email" type="email" required autoComplete="email"
          defaultValue={state?.fields?.email} />
      </div>
      <div>
        <label className="label" htmlFor="password">Password</label>
        <input className="input" id="password" name="password" type="password" required autoComplete="current-password" />
      </div>
      <button className="btn-primary btn-lg w-full" disabled={pending}>{pending ? "Signing in…" : "Sign in →"}</button>
    </form>
  );
}
