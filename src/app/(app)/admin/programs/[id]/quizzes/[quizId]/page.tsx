import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireProgramAccess } from "@/lib/auth";
import { deleteQuestion, deleteQuiz } from "@/app/actions/admin";
import { SubmitButton } from "@/components/submit-button";
import { formatDate } from "@/lib/utils";
import { QuizSettingsForm } from "../quiz-settings-form";
import { QuestionForm } from "./question-form";
import { BulkImport } from "./bulk-import";
import { HostLiveButton } from "@/components/host-live-button";

export const metadata = { title: "Quiz editor" };

const TYPE_LABEL = { SINGLE: "Single answer", MULTIPLE: "Multiple answers", TRUE_FALSE: "True / False" } as const;

export default async function QuizEditor(props: PageProps<"/admin/programs/[id]/quizzes/[quizId]">) {
  const { id, quizId } = await props.params;
  await requireProgramAccess(id);
  const quiz = await db.quiz.findFirst({
    where: { id: quizId, programId: id },
    include: {
      questions: { orderBy: { order: "asc" }, include: { options: { orderBy: { order: "asc" } } } },
      attempts: {
        where: { submittedAt: { not: null } },
        orderBy: { submittedAt: "desc" },
        include: { user: { select: { name: true, email: true } } },
      },
    },
  });
  if (!quiz) notFound();
  const totalPoints = quiz.questions.reduce((s, q) => s + q.points, 0);

  return (
    <div className="space-y-6">
      <Link href={`/admin/programs/${id}/quizzes`} className="text-sm text-muted hover:text-ink">← All quizzes</Link>
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-bold">{quiz.title} <span className="text-sm font-normal text-muted">· {quiz.questions.length} questions · {totalPoints} points</span></h2>
            <div className="flex flex-wrap items-center gap-2">
              {!quiz.published && quiz.questions.length > 0 && <span className="badge-warn">Draft: publish in settings →</span>}
              <HostLiveButton quizId={quiz.id} disabled={quiz.questions.length === 0} />
            </div>
          </div>

          {quiz.questions.map((q, i) => (
            <details key={q.id} className="card group">
              <summary className="flex cursor-pointer list-none items-start gap-3 p-4">
                <span className="font-mono text-sm text-muted">Q{i + 1}</span>
                <div className="flex-1">
                  <p className="font-medium">{q.text}</p>
                  <ul className="mt-2 flex flex-wrap gap-1.5">
                    {q.options.map((o) => (
                      <li key={o.id} className={o.isCorrect ? "badge-ok" : "badge-muted"}>{o.isCorrect && "✓ "}{o.text}</li>
                    ))}
                  </ul>
                </div>
                <div className="text-right text-xs text-muted">
                  <p>{TYPE_LABEL[q.type]}</p><p>{q.points} pt</p>
                  <p className="mt-1 font-semibold text-brand group-open:hidden">Edit</p>
                </div>
              </summary>
              <div className="border-t border-line bg-paper/60 p-4">
                <QuestionForm quizId={quiz.id} question={q} />
                <form action={deleteQuestion} className="mt-3 border-t border-line pt-3 text-right">
                  <input type="hidden" name="id" value={q.id} />
                  <input type="hidden" name="quizId" value={quiz.id} />
                  <SubmitButton className="btn-danger btn-sm" pendingText="…" confirm="Delete this question?">Delete question</SubmitButton>
                </form>
              </div>
            </details>
          ))}

          <div className="card p-5">
            <h3 className="mb-3 font-semibold">Add a question</h3>
            <QuestionForm quizId={quiz.id} />
          </div>
          <details className="card">
            <summary className="cursor-pointer list-none p-5 font-semibold">Bulk import questions <span className="text-sm font-normal text-muted">(paste many at once)</span></summary>
            <div className="border-t border-line p-5"><BulkImport quizId={quiz.id} /></div>
          </details>
        </div>

        <div className="space-y-6">
          <div className="card self-start p-5">
            <h2 className="mb-4 font-semibold">Settings</h2>
            <QuizSettingsForm quiz={quiz} />
          </div>
          <form action={deleteQuiz} className="text-right">
            <input type="hidden" name="id" value={quiz.id} />
            <SubmitButton className="btn-danger btn-sm" pendingText="Deleting…" confirm={`Delete quiz "${quiz.title}" and all attempts?`}>Delete quiz</SubmitButton>
          </form>
        </div>
      </div>

      <section className="card overflow-x-auto">
        <div className="border-b border-line px-5 py-3 font-semibold">Results ({quiz.attempts.length} submissions)</div>
        {quiz.attempts.length === 0 ? (
          <p className="p-5 text-sm text-muted">No submissions yet.</p>
        ) : (
          <table className="table table-cards">
            <thead><tr><th>Learner</th><th>Submitted</th><th>Score</th><th>Result</th></tr></thead>
            <tbody>
              {quiz.attempts.map((a) => (
                <tr key={a.id}>
                  <td><p className="font-medium">{a.user.name}</p><p className="text-xs text-muted">{a.user.email}</p></td>
                  <td>{formatDate(a.submittedAt)}</td>
                  <td>{a.score}/{a.maxScore} ({a.percent}%)</td>
                  <td><span className={a.passed ? "badge-ok" : "badge-bad"}>{a.passed ? "Passed" : "Failed"}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
