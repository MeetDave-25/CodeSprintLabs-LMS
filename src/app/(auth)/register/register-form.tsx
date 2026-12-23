"use client";
import { useActionState, useState } from "react";
import { GraduationCap, School } from "lucide-react";
import { register } from "@/app/actions/auth";
import { FormError } from "@/components/ui";

type College = { id: string; name: string; city: string | null };

export function RegisterForm({ next, colleges }: { next: string; colleges: College[] }) {
  const [state, action, pending] = useActionState(register, undefined);
  const f = state?.fields ?? {};
  const [collegeId, setCollegeId] = useState(f.collegeId ?? "");
  return (
    <form action={action} className="mt-8 space-y-4">
      <input type="hidden" name="next" value={next} />
      <FormError message={state?.error} />
      <fieldset>
        <legend className="label">I am a</legend>
        <div className="grid grid-cols-2 gap-2">
          {[
            { v: "STUDENT", t: "Student", d: "Workshops & courses", icon: GraduationCap },
            { v: "FACULTY", t: "Faculty", d: "FDPs & workshops", icon: School },
          ].map((o) => (
            <label key={o.v}
              className="card flex cursor-pointer items-center gap-3 p-3 transition has-[:checked]:border-brand has-[:checked]:bg-brand-soft has-[:checked]:ring-4 has-[:checked]:ring-brand/10">
              <input type="radio" name="role" value={o.v} className="sr-only"
                defaultChecked={(f.role ?? "STUDENT") === o.v} />
              <span className="icon-tile size-9 bg-card text-ink shadow-sm"><o.icon className="size-4" /></span>
              <span><span className="block text-sm font-semibold">{o.t}</span>
              <span className="text-xs text-muted">{o.d}</span></span>
            </label>
          ))}
        </div>
      </fieldset>
      <div>
        <label className="label" htmlFor="name">Full name</label>
        <input className="input" id="name" name="name" required defaultValue={f.name} autoComplete="name" />
      </div>
      <div>
        <label className="label" htmlFor="email">Email</label>
        <input className="input" id="email" name="email" type="email" required defaultValue={f.email} autoComplete="email" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="collegeId">College / institution</label>
          {colleges.length > 0 ? (
            <>
              <select className="input" id="collegeId" name="collegeId" value={collegeId} onChange={(e) => setCollegeId(e.target.value)}>
                <option value="">Not listed / other</option>
                {colleges.map((c) => <option key={c.id} value={c.id}>{c.name}{c.city ? ` · ${c.city}` : ""}</option>)}
              </select>
              {!collegeId && <input className="input mt-2" name="institution" defaultValue={f.institution} placeholder="Type your college name" aria-label="College name" />}
            </>
          ) : (
            <input className="input" id="institution" name="institution" defaultValue={f.institution} />
          )}
        </div>
        <div>
          <label className="label" htmlFor="phone">Phone <span className="text-muted">(optional)</span></label>
          <input className="input" id="phone" name="phone" type="tel" defaultValue={f.phone} autoComplete="tel" />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="password">Password</label>
        <input className="input" id="password" name="password" type="password" required minLength={8} autoComplete="new-password" />
        <p className="hint">At least 8 characters.</p>
      </div>
      <button className="btn-primary btn-lg w-full" disabled={pending}>{pending ? "Creating account…" : "Create account →"}</button>
    </form>
  );
}
