"use client";
import { useActionState, useState } from "react";
import { saveProgram } from "@/app/actions/admin";
import { FormError, FormSuccess } from "@/components/ui";
import { slugify } from "@/lib/utils";

export type ProgramFormValues = {
  id?: string;
  title?: string;
  slug?: string;
  tagline?: string | null;
  description?: string;
  type?: string;
  audience?: string;
  mode?: string;
  level?: string | null;
  durationText?: string | null;
  startDate?: string;
  endDate?: string;
  enrollMode?: string;
  accessCode?: string | null;
  certificateEnabled?: boolean;
  published?: boolean;
  instructorId?: string | null;
};

export function ProgramForm({
  initial = {},
  instructors,
}: {
  initial?: ProgramFormValues;
  instructors: { id: string; name: string }[] | null;
}) {
  const [state, action, pending] = useActionState(saveProgram, undefined);
  const [title, setTitle] = useState(initial.title ?? "");
  const [slug, setSlug] = useState(initial.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(initial.slug));
  const [enrollMode, setEnrollMode] = useState(initial.enrollMode ?? "OPEN");

  return (
    <form action={action} className="space-y-6">
      {initial.id && <input type="hidden" name="id" value={initial.id} />}
      <FormError message={state?.error} />
      <FormSuccess message={state?.message} />

      <section className="card space-y-4 p-6">
        <h2 className="font-semibold">Basics</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="label" htmlFor="type">Type</label>
            <select id="type" name="type" className="input" defaultValue={initial.type ?? "WORKSHOP"}>
              <option value="WORKSHOP">Workshop</option>
              <option value="FDP">FDP (Faculty Development Program)</option>
              <option value="COURSE">Course</option>
            </select>
          </div>
          <div>
            <label className="label" htmlFor="audience">Audience</label>
            <select id="audience" name="audience" className="input" defaultValue={initial.audience ?? "ALL"}>
              <option value="STUDENTS">Students</option>
              <option value="FACULTY">Faculty only</option>
              <option value="ALL">Students & faculty</option>
            </select>
          </div>
          <div>
            <label className="label" htmlFor="mode">Delivery</label>
            <select id="mode" name="mode" className="input" defaultValue={initial.mode ?? "ONLINE"}>
              <option value="ONLINE">Online (live)</option>
              <option value="OFFLINE">In person</option>
              <option value="HYBRID">Hybrid</option>
              <option value="SELF_PACED">Self-paced</option>
            </select>
          </div>
        </div>
        <div>
          <label className="label" htmlFor="title">Title</label>
          <input id="title" name="title" className="input" required value={title}
            placeholder="e.g. 5-Day FDP on Generative AI for Educators"
            onChange={(e) => { setTitle(e.target.value); if (!slugTouched) setSlug(slugify(e.target.value)); }} />
        </div>
        <div>
          <label className="label" htmlFor="slug">URL</label>
          <div className="flex items-center rounded-lg border border-line bg-paper pl-3 text-sm text-muted focus-within:border-brand">
            /programs/
            <input id="slug" name="slug" className="w-full bg-transparent py-2 pr-3 text-ink outline-none" value={slug}
              onChange={(e) => { setSlug(slugify(e.target.value)); setSlugTouched(true); }} />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="tagline">One-line summary</label>
          <input id="tagline" name="tagline" className="input" defaultValue={initial.tagline ?? ""}
            placeholder="Hands-on sessions on prompt engineering, AI tools for teaching and assessment." />
        </div>
        <div>
          <label className="label" htmlFor="description">Description</label>
          <textarea id="description" name="description" rows={6} className="input font-mono text-[13px]" defaultValue={initial.description ?? ""}
            placeholder={"## What you'll learn\n- Point one\n- Point two"} />
          <p className="hint">Supports simple markdown: ## headings, - lists, **bold**, `code`, [links](https://…)</p>
        </div>
      </section>

      <section className="card space-y-4 p-6">
        <h2 className="font-semibold">Schedule</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="label" htmlFor="startDate">Start date</label>
            <input id="startDate" name="startDate" type="date" className="input" defaultValue={initial.startDate} />
          </div>
          <div>
            <label className="label" htmlFor="endDate">End date</label>
            <input id="endDate" name="endDate" type="date" className="input" defaultValue={initial.endDate} />
          </div>
          <div>
            <label className="label" htmlFor="durationText">Duration</label>
            <input id="durationText" name="durationText" className="input" defaultValue={initial.durationText ?? ""} placeholder="5 days · 2 hrs/day" />
          </div>
          <div>
            <label className="label" htmlFor="level">Level</label>
            <select id="level" name="level" className="input" defaultValue={initial.level ?? ""}>
              <option value="">Not set</option>
              <option>Beginner</option>
              <option>Intermediate</option>
              <option>Advanced</option>
            </select>
          </div>
        </div>
        {instructors && (
          <div className="sm:w-1/2">
            <label className="label" htmlFor="instructorId">Instructor</label>
            <select id="instructorId" name="instructorId" className="input" defaultValue={initial.instructorId ?? ""}>
              <option value="">CodeSprint Labs team</option>
              {instructors.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
            </select>
            <p className="hint">Instructors can manage content, quizzes and learners for their programs.</p>
          </div>
        )}
      </section>

      <section className="card space-y-4 p-6">
        <h2 className="font-semibold">Enrollment & completion</h2>
        <div className="grid gap-2 sm:grid-cols-3">
          {[
            { v: "OPEN", t: "Open", d: "Any signed-in user can join" },
            { v: "CODE", t: "Access code", d: "Share a code with a college batch" },
            { v: "APPROVAL", t: "Approval", d: "Users request, you approve" },
          ].map((o) => (
            <label key={o.v} className="card cursor-pointer p-3 has-[:checked]:border-brand has-[:checked]:bg-brand-soft">
              <input type="radio" name="enrollMode" value={o.v} className="sr-only" checked={enrollMode === o.v}
                onChange={() => setEnrollMode(o.v)} />
              <span className="block text-sm font-semibold">{o.t}</span>
              <span className="text-xs text-muted">{o.d}</span>
            </label>
          ))}
        </div>
        {enrollMode === "CODE" && (
          <div className="sm:w-1/2">
            <label className="label" htmlFor="accessCode">Access code</label>
            <input id="accessCode" name="accessCode" className="input font-mono uppercase" defaultValue={initial.accessCode ?? ""} placeholder="GECA-FDP-26" />
          </div>
        )}
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="certificateEnabled" defaultChecked={initial.certificateEnabled ?? true} className="size-4 accent-[var(--color-brand)]" />
          Issue a certificate when a learner completes every lesson and passes every quiz
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="published" defaultChecked={initial.published ?? false} className="size-4 accent-[var(--color-brand)]" />
          Published (visible in the catalog)
        </label>
      </section>

      <div className="flex justify-end gap-2">
        <button className="btn-primary" disabled={pending}>{pending ? "Saving…" : initial.id ? "Save changes" : "Create & add content →"}</button>
      </div>
    </form>
  );
}
