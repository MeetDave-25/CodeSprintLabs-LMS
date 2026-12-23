import Link from "next/link";
import { db } from "@/lib/db";
import { requireProgramAccess } from "@/lib/auth";
import { EmptyState } from "@/components/ui";
import { QuizSettingsForm } from "./quiz-settings-form";
import { HostLiveButton } from "@/components/host-live-button";

export const metadata = { title: "Quizzes" };

export default async function QuizzesPage(props: PageProps<"/admin/programs/[id]/quizzes">) {
  const { id } = await props.params;
  await requireProgramAccess(id);
  const quizzes = await db.quiz.findMany({
    where: { programId: id },
    orderBy: { order: "asc" },
    include: { _count: { select: { questions: true } }, attempts: { where: { submittedAt: { not: null } }, select: { percent: true, passed: true } } },
  });

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
      <div>
        {quizzes.length === 0 ? (
          <EmptyState title="No quizzes yet" body="Create a quiz on the right, then add questions one by one or paste them in bulk." />
        ) : (
          <div className="card overflow-x-auto">
            <table className="table table-cards">
              <thead><tr><th>Quiz</th><th>Questions</th><th>Attempts</th><th>Avg</th><th>Pass rate</th><th>Status</th><th></th></tr></thead>
              <tbody>
                {quizzes.map((q) => {
                  const n = q.attempts.length;
                  const avg = n ? Math.round(q.attempts.reduce((s, a) => s + a.percent, 0) / n) : null;
                  const pass = n ? Math.round((q.attempts.filter((a) => a.passed).length / n) * 100) : null;
                  return (
                    <tr key={q.id}>
                      <td><Link href={`/admin/programs/${id}/quizzes/${q.id}`} className="font-semibold hover:text-brand">{q.title}</Link>
                        <p className="text-xs text-muted">{q.timeLimitMin ? `${q.timeLimitMin} min` : "Untimed"} · pass {q.passPercent}%</p></td>
                      <td>{q._count.questions}</td>
                      <td>{n}</td>
                      <td>{avg === null ? "–" : `${avg}%`}</td>
                      <td>{pass === null ? "–" : `${pass}%`}</td>
                      <td><span className={q.published ? "badge-ok" : "badge-muted"}>{q.published ? "Published" : "Draft"}</span></td>
                      <td><HostLiveButton quizId={q.id} disabled={q._count.questions === 0} compact /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <div className="card self-start p-5">
        <h2 className="mb-4 font-semibold">New quiz</h2>
        <QuizSettingsForm programId={id} />
      </div>
    </div>
  );
}
