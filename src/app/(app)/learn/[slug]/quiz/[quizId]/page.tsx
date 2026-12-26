import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { loadLearning } from "@/lib/learn";
import { closeExpiredAttempts } from "@/lib/attempts";
import { startAttempt } from "@/app/actions/learn";
import { SubmitButton } from "@/components/submit-button";
import { formatDate } from "@/lib/utils";
import { ClipboardList, HelpCircle, PlayCircle, RotateCcw, Target, Timer, Trophy } from "lucide-react";
import { ProgressRing } from "@/components/visuals";

export default async function QuizIntro(props: PageProps<"/learn/[slug]/quiz/[quizId]">) {
  const { slug, quizId } = await props.params;
  const { user, program, enrollment } = await loadLearning(slug);
  const quiz = await db.quiz.findFirst({
    where: { id: quizId, programId: program.id },
    include: { _count: { select: { questions: true } } },
  });
  if (!quiz || (!quiz.published && !enrollment)) notFound();

  await closeExpiredAttempts(user.id, quizId);

  const attempts = await db.quizAttempt.findMany({
    where: { quizId, userId: user.id },
    orderBy: { startedAt: "desc" },
  });
  const open = attempts.find((a) => !a.submittedAt);
  const used = attempts.length;
  const left = quiz.maxAttempts === 0 ? Infinity : quiz.maxAttempts - used;
  const best = attempts.filter((a) => a.submittedAt).reduce((m, a) => Math.max(m, a.percent), -1);
  const passed = attempts.some((a) => a.passed);

  return (
    <div className="space-y-6">
      <div className="card overflow-hidden">
        <div className="surface-dark relative p-6 sm:p-8">
          <div className="relative flex items-start justify-between gap-4">
            <div className="flex items-start gap-4">
              <span className="icon-tile size-12 bg-lime text-ink"><ClipboardList className="size-6" /></span>
              <div>
                <p className="eyebrow !text-[#f5f4ef]/50">Quiz</p>
                <h1 className="mt-1 text-2xl font-bold tracking-[-0.03em] sm:text-4xl">{quiz.title}</h1>
                {quiz.description && <p className="mt-2 text-[#f5f4ef]/65">{quiz.description}</p>}
              </div>
            </div>
            {best >= 0 && <ProgressRing value={best} size={72} stroke={7} light />}
          </div>
        </div>
        <div className="p-6 sm:p-8">
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {([
            [HelpCircle, "Questions", quiz._count.questions],
            [Timer, "Time limit", quiz.timeLimitMin ? `${quiz.timeLimitMin} min` : "None"],
            [Target, "Pass mark", `${quiz.passPercent}%`],
            [RotateCcw, "Attempts", quiz.maxAttempts === 0 ? "Unlimited" : `${used}/${quiz.maxAttempts} used`],
          ] as const).map(([Icon, k, v]) => (
            <div key={k} className="rounded-xl border border-line bg-paper p-3.5">
              <dt className="flex items-center gap-1.5 text-xs text-muted"><Icon className="size-3.5" />{k}</dt>
              <dd className="mt-0.5 text-lg font-bold">{v}</dd>
            </div>
          ))}
        </dl>
        {quiz.timeLimitMin && (
          <p className="mt-4 flex gap-2 rounded-xl bg-info-soft p-3 text-sm text-info"><Timer className="size-4 shrink-0" />The timer starts when you begin and keeps running if you leave the page. Answers are saved automatically and submitted when time runs out.</p>
        )}
        <div className="mt-6 flex flex-wrap items-center gap-3">
          {!enrollment ? (
            <p className="text-sm text-warn">Preview mode: staff can view quizzes in the admin panel.</p>
          ) : quiz._count.questions === 0 ? (
            <p className="text-sm text-muted">This quiz has no questions yet.</p>
          ) : open ? (
            <Link href={`/learn/${slug}/quiz/${quiz.id}/attempt/${open.id}`} className="btn-primary btn-lg w-full sm:w-auto"><PlayCircle className="size-4" />Resume attempt</Link>
          ) : left > 0 ? (
            <form action={startAttempt} className="w-full sm:w-auto">
              <input type="hidden" name="quizId" value={quiz.id} />
              <SubmitButton className="btn-primary btn-lg w-full sm:w-auto" pendingText="Starting…">{used === 0 ? <><PlayCircle className="size-4" />Start quiz</> : <><RotateCcw className="size-4" />Try again</>}</SubmitButton>
            </form>
          ) : (
            <p className="text-sm font-medium text-ink-soft">You have used all attempts for this quiz.</p>
          )}
          {passed && <span className="badge-ok py-1"><Trophy className="size-3.5" />Passed · best {best}%</span>}
          {!passed && best >= 0 && <span className="badge-muted py-1">Best score {best}%</span>}
        </div>
        </div>
      </div>

      {attempts.some((a) => a.submittedAt) && (
        <div className="card overflow-hidden">
          <table className="table table-cards">
            <thead><tr><th>Attempt</th><th>Date</th><th>Score</th><th>Result</th><th /></tr></thead>
            <tbody>
              {attempts.filter((a) => a.submittedAt).map((a, i, arr) => (
                <tr key={a.id}>
                  <td>#{arr.length - i}</td>
                  <td>{formatDate(a.submittedAt)}</td>
                  <td>{a.score}/{a.maxScore} ({a.percent}%)</td>
                  <td><span className={a.passed ? "badge-ok" : "badge-bad"}>{a.passed ? "Passed" : "Not passed"}</span></td>
                  <td className="text-right"><Link className="text-sm font-semibold text-brand" href={`/learn/${slug}/quiz/${quiz.id}/attempt/${a.id}`}>Review</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
