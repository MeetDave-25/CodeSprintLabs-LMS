import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { loadLearning } from "@/lib/learn";
import { finalizeAttempt, isExpired, msLeft } from "@/lib/attempts";
import { isCorrect, parseAnswers } from "@/lib/quiz";
import { cn } from "@/lib/utils";
import { QuizRunner } from "./quiz-runner";
import { ArrowLeft, Check, Lightbulb, RotateCcw, X } from "lucide-react";
import { ProgressRing } from "@/components/visuals";

export default async function AttemptPage(props: PageProps<"/learn/[slug]/quiz/[quizId]/attempt/[attemptId]">) {
  const { slug, quizId, attemptId } = await props.params;
  const { user } = await loadLearning(slug);

  let attempt = await db.quizAttempt.findUnique({ where: { id: attemptId } });
  if (!attempt || attempt.userId !== user.id || attempt.quizId !== quizId) notFound();

  if (!attempt.submittedAt && isExpired(attempt.deadline)) {
    await finalizeAttempt(attempt.id);
    attempt = (await db.quizAttempt.findUnique({ where: { id: attemptId } }))!;
  }

  const quiz = await db.quiz.findUnique({
    where: { id: quizId },
    include: { questions: { include: { options: { orderBy: { order: "asc" } } } } },
  });
  if (!quiz) notFound();

  const order = (attempt.questionOrder as string[]) ?? [];
  const byId = new Map(quiz.questions.map((q) => [q.id, q]));
  const questions = order.map((id) => byId.get(id)).filter((q) => q !== undefined);
  const answers = parseAnswers(attempt.answers);

  if (!attempt.submittedAt) {
    return (
      <QuizRunner
        attemptId={attempt.id}
        title={quiz.title}
        deadline={attempt.deadline?.toISOString() ?? null}
        initialMsLeft={msLeft(attempt.deadline)}
        initialAnswers={answers}
        // Never send isCorrect to the browser while the attempt is open.
        questions={questions.map((q) => ({
          id: q.id,
          text: q.text,
          type: q.type,
          points: q.points,
          options: q.options.map((o) => ({ id: o.id, text: o.text })),
        }))}
      />
    );
  }

  const reveal = quiz.showAnswers;
  return (
    <div className="space-y-6">
      <div className={cn("relative overflow-hidden rounded-[24px] p-6 sm:p-8",
        attempt.passed ? "bg-lime text-ink" : "surface-dark")}>
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center">
          <div className="grid place-items-center rounded-full bg-card p-1.5">
            <ProgressRing value={attempt.percent} size={110} stroke={10} />
          </div>
          <div className="flex-1">
            <p className="font-mono text-xs tracking-wider uppercase opacity-60">{quiz.title} · Result</p>
            <p className="mt-1 flex items-center gap-2 text-3xl font-bold tracking-[-0.03em] sm:text-4xl">
              {attempt.passed ? <>You <span className="serif-italic font-normal">passed.</span></> : <>Not this <span className="serif-italic font-normal text-lime">time.</span></>}
            </p>
            <p className="mt-1 opacity-75">{attempt.score} of {attempt.maxScore} points · pass mark {quiz.passPercent}%</p>
            {!attempt.passed && <p className="mt-1 text-sm opacity-65">Review the material and try again if you have attempts left.</p>}
            <div className="mt-5 flex flex-wrap gap-2">
              <Link href={`/learn/${slug}/quiz/${quizId}`} className={attempt.passed ? "btn-primary" : "btn-accent"}>{attempt.passed ? <><ArrowLeft className="size-4" />Back to quiz</> : <><RotateCcw className="size-4" />Quiz page</>}</Link>
              <Link href={`/learn/${slug}`} className={attempt.passed ? "btn-ghost border-ink/30" : "btn-glass"}>Program overview</Link>
            </div>
          </div>
        </div>
      </div>

      {reveal ? (
        <ol className="space-y-4">
          {questions.map((q, i) => {
            const picked = answers[q.id] ?? [];
            const right = isCorrect(q, picked);
            return (
              <li key={q.id} className={cn("card border-l-4 p-5", right ? "border-l-ok" : "border-l-bad")}>
                <div className="flex items-start justify-between gap-4">
                  <p className="font-medium"><span className="mr-2 text-muted">Q{i + 1}.</span>{q.text}</p>
                  <span className={right ? "badge-ok" : "badge-bad"}>{right ? `+${q.points}` : "0"}</span>
                </div>
                <ul className="mt-3 space-y-1.5">
                  {q.options.map((o) => {
                    const chosen = picked.includes(o.id);
                    return (
                      <li key={o.id} className={cn("flex items-center gap-2 rounded-lg border px-3 py-2 text-sm",
                        o.isCorrect ? "border-ok/40 bg-ok-soft" : chosen ? "border-bad/40 bg-bad-soft" : "border-line")}>
                        <span className="grid size-5 shrink-0 place-items-center">{o.isCorrect ? <Check className="size-4 text-ok" strokeWidth={3} /> : chosen ? <X className="size-4 text-bad" strokeWidth={3} /> : null}</span>
                        <span className="flex-1">{o.text}</span>
                        {chosen && <span className="text-xs text-muted">your answer</span>}
                      </li>
                    );
                  })}
                </ul>
                {q.explanation && <p className="mt-3 flex gap-2 rounded-xl bg-lime-soft px-3.5 py-2.5 text-sm text-ink"><Lightbulb className="size-4 shrink-0" />{q.explanation}</p>}
              </li>
            );
          })}
        </ol>
      ) : (
        <p className="card p-6 text-sm text-muted">Answers for this quiz are not shown after submission.</p>
      )}
    </div>
  );
}
