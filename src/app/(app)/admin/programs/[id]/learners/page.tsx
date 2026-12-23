import Link from "next/link";
import { requireProgramAccess } from "@/lib/auth";
import { programReport } from "@/lib/report";
import { approveAllPending, setEnrollmentStatus } from "@/app/actions/admin";
import { SubmitButton } from "@/components/submit-button";
import { EmptyState, ProgressBar } from "@/components/ui";
import { ROLE_LABEL, formatDate } from "@/lib/utils";
import { EnrollByEmail } from "./enroll-by-email";
import { Avatar } from "@/components/visuals";

export const metadata = { title: "Learners" };

const STATUS_BADGE = { ACTIVE: "badge-brand", COMPLETED: "badge-ok", PENDING: "badge-warn", REJECTED: "badge-bad" } as const;

function StatusButton({ id, status, label, className }: { id: string; status: string; label: string; className: string }) {
  return (
    <form action={setEnrollmentStatus}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="status" value={status} />
      <SubmitButton className={className} pendingText="…" confirm={status === "REMOVE" ? "Remove this learner from the program? Their progress is kept if they re-enroll." : undefined}>{label}</SubmitButton>
    </form>
  );
}

export default async function LearnersPage(props: PageProps<"/admin/programs/[id]/learners">) {
  const { id } = await props.params;
  const { program } = await requireProgramAccess(id);
  const { rows, lessonTotal, quizzes } = await programReport(id);
  const pending = rows.filter((r) => r.enrollment.status === "PENDING");
  const others = rows.filter((r) => r.enrollment.status !== "PENDING");

  return (
    <div className="space-y-6">
      {pending.length > 0 && (
        <section className="card overflow-x-auto border-warn/30">
          <div className="flex items-center justify-between border-b border-line bg-warn-soft px-5 py-3">
            <p className="font-semibold text-warn">{pending.length} pending request{pending.length > 1 ? "s" : ""}</p>
            <form action={approveAllPending}>
              <input type="hidden" name="programId" value={id} />
              <SubmitButton className="btn-primary btn-sm" pendingText="Approving…">Approve all</SubmitButton>
            </form>
          </div>
          <table className="table table-cards">
            <tbody>
              {pending.map((r) => (
                <tr key={r.enrollment.id}>
                  <td><p className="font-medium">{r.user.name}</p><p className="text-xs text-muted">{r.user.email}</p></td>
                  <td className="text-sm text-ink-soft">{ROLE_LABEL[r.user.role]}{r.user.institution && ` · ${r.user.institution}`}</td>
                  <td className="text-xs text-muted">{formatDate(r.enrollment.createdAt)}</td>
                  <td><div className="flex justify-end gap-2">
                    <StatusButton id={r.enrollment.id} status="ACTIVE" label="Approve" className="btn-primary btn-sm" />
                    <StatusButton id={r.enrollment.id} status="REJECTED" label="Reject" className="btn-danger btn-sm" />
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
        <section className="card min-w-0 flex-1 overflow-x-auto">
          <div className="flex items-center justify-between border-b border-line px-5 py-3">
            <p className="font-semibold">Learners ({others.length})</p>
            {rows.length > 0 && (
              <Link href={`/admin/programs/${id}/learners/export`} className="btn-ghost btn-sm" prefetch={false}>⬇ Export CSV</Link>
            )}
          </div>
          {others.length === 0 ? (
            <div className="p-5">
              <EmptyState title="No learners yet"
                body={program.published ? "Share the program link, or enroll people by email." : "Publish the program so learners can find and join it."} />
            </div>
          ) : (
            <table className="table table-cards">
              <thead>
                <tr>
                  <th>Learner</th>
                  <th>Lessons ({lessonTotal})</th>
                  {quizzes.map((q) => <th key={q.id} className="max-w-28 truncate" title={q.title}>{q.title}</th>)}
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {others.map((r) => (
                  <tr key={r.enrollment.id}>
                    <td className="min-w-48"><div className="flex items-center gap-3"><Avatar name={r.user.name} size="sm" /><div><p className="font-medium">{r.user.name}</p>
                      <p className="text-xs text-muted">{r.user.email}{r.user.institution && ` · ${r.user.institution}`}</p></div></div></td>
                    <td className="min-w-32"><p className="mb-1 text-xs">{r.lessonsDone}/{lessonTotal}</p><ProgressBar value={r.lessonPct} /></td>
                    {r.scores.map((sc, i) => (
                      <td key={i}>{sc === null ? <span className="text-muted">–</span> : <span className="font-medium">{sc}%</span>}</td>
                    ))}
                    <td>
                      <span className={STATUS_BADGE[r.enrollment.status]}>{r.enrollment.status.toLowerCase()}</span>
                      {r.certificate && <Link href={`/certificate/${r.certificate}`} className="ml-1" title="Certificate">🏅</Link>}
                    </td>
                    <td className="text-right">
                      {r.enrollment.status === "REJECTED"
                        ? <StatusButton id={r.enrollment.id} status="ACTIVE" label="Approve" className="btn-ghost btn-sm" />
                        : <StatusButton id={r.enrollment.id} status="REMOVE" label="Remove" className="btn-ghost btn-sm" />}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
        <aside className="card p-5 lg:w-80">
          <h2 className="font-semibold">Enroll by email</h2>
          <p className="mt-1 mb-3 text-sm text-muted">For a college batch: paste the emails of people who already have accounts.</p>
          <EnrollByEmail programId={id} />
          {program.enrollMode === "CODE" && program.accessCode && (
            <p className="mt-4 rounded-lg bg-brand-soft px-3 py-2 text-sm">Access code: <b className="font-mono">{program.accessCode}</b></p>
          )}
        </aside>
      </div>
    </div>
  );
}
