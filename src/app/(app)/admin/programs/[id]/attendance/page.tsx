import Link from "next/link";
import { Check, Download, Lock, MonitorUp, Plus, Trash2, Unlock } from "lucide-react";
import { requireProgramAccess } from "@/lib/auth";
import { attendanceRegister } from "@/lib/attendance-report";
import { createSession, deleteSession, setMinAttendance, toggleAttendance, toggleSessionOpen } from "@/app/actions/attendance";
import { SubmitButton } from "@/components/submit-button";
import { EmptyState } from "@/components/ui";
import { cn, formatDate } from "@/lib/utils";
import { FormButton } from "@/components/submit-button";

export const metadata = { title: "Attendance" };

export default async function AttendancePage(props: PageProps<"/admin/programs/[id]/attendance">) {
  const { id } = await props.params;
  const { program } = await requireProgramAccess(id);
  const { sessions, rows } = await attendanceRegister(id);
  const avg = rows.length ? Math.round(rows.reduce((n, r) => n + r.percent, 0) / rows.length) : 0;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        {/* Sessions */}
        <section className="card overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
            <h2 className="font-semibold">Class sessions</h2>
            <span className="font-mono text-[11px] tracking-wider text-muted uppercase">{sessions.length} held · avg {avg}%</span>
          </div>
          {sessions.length === 0 ? (
            <p className="p-5 text-sm text-muted">Add a session for each live class (e.g. &ldquo;Day 1&rdquo;). Then open check-in and project the QR at the start of class.</p>
          ) : (
            <ul className="divide-y divide-line">
              {sessions.map((s) => (
                <li key={s.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
                  <span className={cn("size-2 shrink-0 rounded-full", s.open ? "animate-pulse bg-[#65a30d]" : "bg-black/20")} />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{s.title}</p>
                    <p className="text-xs text-muted">{formatDate(s.startsAt)} · {s.attendance.length} present{s.open && " · check-in open"}</p>
                  </div>
                  <Link href={`/present/attendance/${s.id}`} target="_blank" className="btn-accent btn-sm"><MonitorUp className="size-3.5" />Present QR</Link>
                  <form action={toggleSessionOpen}>
                    <input type="hidden" name="sessionId" value={s.id} />
                    <SubmitButton className="btn-ghost btn-sm" pendingText="…">{s.open ? <><Lock className="size-3.5" />Close</> : <><Unlock className="size-3.5" />Open</>}</SubmitButton>
                  </form>
                  <form action={deleteSession}>
                    <input type="hidden" name="sessionId" value={s.id} />
                    <SubmitButton className="btn-ghost btn-sm text-bad" pendingText="…" confirm={`Delete "${s.title}" and its attendance records?`} aria-label="Delete session"><Trash2 className="size-3.5" /></SubmitButton>
                  </form>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="space-y-4">
          <form action={createSession} className="card space-y-3 p-5">
            <h2 className="font-semibold">New session</h2>
            <input type="hidden" name="programId" value={id} />
            <div><label className="label" htmlFor="title">Title</label>
              <input id="title" name="title" className="input" placeholder={`Day ${sessions.length + 1}`} maxLength={120} /></div>
            <div><label className="label" htmlFor="startsAt">Date &amp; time</label>
              <input id="startsAt" name="startsAt" type="datetime-local" className="input" />
              <p className="hint">Leave empty for now.</p></div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="open" defaultChecked className="accent-ink" />Open check-in right away</label>
            <SubmitButton className="btn-primary w-full" pendingText="Adding…"><Plus className="size-4" />Add session</SubmitButton>
          </form>

          <form action={setMinAttendance} className="card space-y-3 p-5">
            <h2 className="font-semibold">Certificate rule</h2>
            <input type="hidden" name="programId" value={id} />
            <div><label className="label" htmlFor="minAttendance">Minimum attendance (%)</label>
              <input id="minAttendance" name="minAttendance" type="number" min={0} max={100} defaultValue={program.minAttendance} className="input" />
              <p className="hint">0 = attendance not required. Otherwise learners need this much attendance, plus all lessons and quizzes, to get the certificate.</p></div>
            <SubmitButton className="btn-ghost w-full" pendingText="Saving…">Save rule</SubmitButton>
          </form>
        </div>
      </div>

      {/* Register */}
      <section className="card overflow-hidden">
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
          <h2 className="font-semibold">Register</h2>
          {sessions.length > 0 && rows.length > 0 && (
            <a href={`/admin/programs/${id}/attendance/export`} className="btn-ghost btn-sm"><Download className="size-3.5" />CSV</a>
          )}
        </div>
        {rows.length === 0 || sessions.length === 0 ? (
          <div className="p-5"><EmptyState title="Nothing to show yet" body="The register fills in once the program has enrolled learners and at least one session." /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>Learner</th>
                  {sessions.map((s) => <th key={s.id} className="text-center whitespace-nowrap" title={formatDate(s.startsAt)}>{s.title}</th>)}
                  <th className="text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.user.id}>
                    <td><p className="font-medium">{r.user.name}</p><p className="text-xs text-muted">{r.user.institution ?? r.user.email}</p></td>
                    {r.cells.map((c, i) => (
                      <td key={sessions[i].id} className="text-center">
                        <form action={toggleAttendance}>
                          <input type="hidden" name="sessionId" value={sessions[i].id} />
                          <input type="hidden" name="userId" value={r.user.id} />
                          <FormButton title={c ? (c === "MANUAL" ? "Marked by staff. Click to remove" : "Checked in by QR. Click to remove") : "Absent. Click to mark present"}
                            className={cn("mx-auto grid size-7 place-items-center rounded-full border transition",
                              c ? (c === "MANUAL" ? "border-ink bg-card text-ink" : "border-ink bg-ink text-lime") : "border-dashed border-black/25 text-transparent hover:text-muted")}>
                            <Check className="size-3.5" strokeWidth={3} />
                          </FormButton>
                        </form>
                      </td>
                    ))}
                    <td className="text-right">
                      <span className={cn("font-semibold tabular-nums", program.minAttendance > 0 && r.percent < program.minAttendance && "text-bad")}>{r.percent}%</span>
                      <p className="text-xs text-muted">{r.attended}/{sessions.length}</p>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="border-t border-line px-5 py-2.5 text-xs text-muted">
          <span className="mr-1 inline-block size-2.5 rounded-full bg-ink align-middle" /> QR check-in
          <span className="mr-1 ml-4 inline-block size-2.5 rounded-full border border-ink align-middle" /> marked by staff
        </p>
      </section>
    </div>
  );
}
