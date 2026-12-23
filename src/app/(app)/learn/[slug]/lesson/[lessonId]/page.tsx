import Link from "next/link";
import { notFound } from "next/navigation";
import { loadLearning } from "@/lib/learn";
import { db } from "@/lib/db";
import { renderMarkdown } from "@/lib/markdown";
import { embedUrl } from "@/lib/utils";
import { toggleLessonComplete } from "@/app/actions/learn";
import { SubmitButton } from "@/components/submit-button";
import { ArrowLeft, ArrowRight, CheckCircle2, Clock, ExternalLink, Undo2 } from "lucide-react";
import { LESSON_META, LessonIcon } from "@/components/visuals";
import { CodeChallenge } from "./code-challenge";
import { requireUser } from "@/lib/auth";

export default async function LessonPage(props: PageProps<"/learn/[slug]/lesson/[lessonId]">) {
  const { slug, lessonId } = await props.params;
  const { program, lessons, doneLessons, enrollment } = await loadLearning(slug);
  const idx = lessons.findIndex((l) => l.id === lessonId);
  if (idx === -1) notFound();
  const lesson = await db.lesson.findUnique({ where: { id: lessonId }, include: { module: { select: { title: true } } } });
  if (!lesson) notFound();

  const prev = lessons[idx - 1];
  const next = lessons[idx + 1];
  const done = doneLessons.has(lesson.id);
  const embed = embedUrl(lesson.url);
  const afterLast = program.quizzes[0] ? `/learn/${slug}/quiz/${program.quizzes[0].id}` : `/learn/${slug}`;
  const nextHref = next ? `/learn/${slug}/lesson/${next.id}` : afterLast;
  const isCode = lesson.type === "CODE";
  const user = await requireUser();
  const saved = isCode && enrollment
    ? (await db.lessonProgress.findUnique({ where: { userId_lessonId: { userId: user.id, lessonId } }, select: { code: true } }))?.code ?? null
    : null;


  return (
    <article>
      <div className="flex items-start gap-4">
        <LessonIcon type={lesson.type} />
        <div>
          <p className="eyebrow">{lesson.module.title}</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">{lesson.title}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted">
            <span className="badge-muted">{LESSON_META[lesson.type].label}</span>
            {lesson.durationMin && <span className="flex items-center gap-1"><Clock className="size-3.5" />{lesson.durationMin} min</span>}
            <span>Lesson {idx + 1} of {lessons.length}</span>
            {done && <span className="badge-ok"><CheckCircle2 className="size-3" />Completed</span>}
          </div>
        </div>
      </div>

      {lesson.url && (
        <div className="mt-6">
          {embed && (lesson.type === "VIDEO" || lesson.type === "PDF") ? (
            <div className={lesson.type === "VIDEO" ? "aspect-video" : "h-[75vh]"}>
              {/\.mp4$/i.test(embed) ? (
                <video src={embed} controls className="size-full rounded-2xl bg-ink shadow-xl" />
              ) : (
                <iframe src={embed} title={lesson.title} className="size-full rounded-2xl border border-line bg-ink shadow-xl"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen" />
              )}
            </div>
          ) : null}
          <a href={lesson.url} target="_blank" rel="noopener noreferrer" className="btn-ghost mt-3">
            <ExternalLink className="size-4" />{lesson.type === "PDF" ? "Open / download file" : lesson.type === "VIDEO" ? "Open video in new tab" : "Open resource"}
          </a>
        </div>
      )}

      {lesson.body && (
        <div className="prose-notes card mt-6 p-6 sm:p-8" dangerouslySetInnerHTML={{ __html: renderMarkdown(lesson.body) }} />
      )}

      {isCode && (
        <CodeChallenge lessonId={lesson.id} language={lesson.language === "python" ? "python" : "javascript"}
          starter={lesson.starterCode} tests={lesson.tests} saved={saved} done={done} canSave={!!enrollment} nextHref={nextHref} />
      )}


      <div className="card mt-8 flex flex-col-reverse gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-2">
          {prev && <Link href={`/learn/${slug}/lesson/${prev.id}`} className="btn-ghost"><ArrowLeft className="size-4" />Previous</Link>}
          <Link href={nextHref} className="btn-ghost">{next ? "Next" : program.quizzes[0] ? "Go to quiz" : "Overview"}<ArrowRight className="size-4" /></Link>
        </div>
        {isCode && enrollment && <p className="text-sm text-muted">{done ? "Completed: you can keep improving your solution." : "Pass all tests to complete this challenge."}</p>}
        {enrollment && !isCode && (
          <form action={toggleLessonComplete}>
            <input type="hidden" name="lessonId" value={lesson.id} />
            <input type="hidden" name="next" value={nextHref} />
            {done ? (
              <SubmitButton className="btn-ghost" pendingText="Updating…"><Undo2 className="size-4" />Mark as not done</SubmitButton>
            ) : (
              <SubmitButton className="btn-accent" pendingText="Saving…"><CheckCircle2 className="size-4" />Mark complete & continue</SubmitButton>
            )}
          </form>
        )}
      </div>
    </article>
  );
}
