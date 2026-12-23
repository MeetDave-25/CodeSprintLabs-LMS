"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { saveAnswers, submitAttempt } from "@/app/actions/learn";
import { cn } from "@/lib/utils";
import { ArrowLeft, ArrowRight, Check, CloudCheck, Loader2, Send, Timer } from "lucide-react";

type RunnerQuestion = {
  id: string;
  text: string;
  type: "SINGLE" | "MULTIPLE" | "TRUE_FALSE";
  points: number;
  options: { id: string; text: string }[];
};

function fmt(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export function QuizRunner({
  attemptId,
  title,
  deadline,
  questions,
  initialAnswers,
  initialMsLeft,
}: {
  attemptId: string;
  title: string;
  deadline: string | null;
  questions: RunnerQuestion[];
  initialAnswers: Record<string, string[]>;
  initialMsLeft: number | null;
}) {
  const [answers, setAnswers] = useState(initialAnswers);
  const [current, setCurrent] = useState(0);
  const [left, setLeft] = useState<number | null>(initialMsLeft);
  const [saving, setSaving] = useState<"idle" | "saving" | "saved">("idle");
  const [submitting, startSubmit] = useTransition();
  const answersRef = useRef(answers);
  const submitted = useRef(false);

  const submit = () => {
    if (submitted.current) return;
    submitted.current = true;
    startSubmit(async () => {
      await submitAttempt(attemptId, answersRef.current);
    });
  };

  // Countdown; auto-submit at zero.
  useEffect(() => {
    if (!deadline) return;
    const end = new Date(deadline).getTime();
    const t = setInterval(() => {
      const ms = end - Date.now();
      setLeft(ms);
      if (ms <= 0) {
        clearInterval(t);
        submit();
      }
    }, 500);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deadline]);

  // Debounced autosave.
  useEffect(() => {
    answersRef.current = answers;
    if (submitted.current) return;
    setSaving("saving");
    const t = setTimeout(async () => {
      await saveAnswers(attemptId, answers);
      setSaving("saved");
    }, 700);
    return () => clearTimeout(t);
  }, [answers, attemptId]);

  const pick = (q: RunnerQuestion, optionId: string) => {
    setAnswers((prev) => {
      const cur = prev[q.id] ?? [];
      const next = q.type === "MULTIPLE"
        ? cur.includes(optionId) ? cur.filter((x) => x !== optionId) : [...cur, optionId]
        : [optionId];
      return { ...prev, [q.id]: next };
    });
  };

  const answered = questions.filter((q) => (answers[q.id]?.length ?? 0) > 0).length;
  const q = questions[current];
  const low = left !== null && left < 60_000;

  return (
    <div>
      <div className="card sticky top-20 z-10 mb-5 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
          <div>
            <p className="font-semibold">{title}</p>
            <p className="flex items-center gap-1.5 text-xs text-muted">
              {answered}/{questions.length} answered ·
              {saving === "saving" ? <><Loader2 className="size-3 animate-spin" />saving</> : saving === "saved" ? <><CloudCheck className="size-3.5 text-ok" />saved</> : null}
            </p>
          </div>
          {left !== null && (
            <p className={cn("flex items-center gap-2 rounded-xl px-3 py-1.5 font-mono text-lg font-bold", low ? "animate-pulse bg-bad-soft text-bad" : "bg-ink text-lime")}>
              <Timer className="size-4" />{fmt(left)}
            </p>
          )}
        </div>
        <div className="h-1 bg-line"><div className="h-full bg-lime transition-all" style={{ width: `${(answered / Math.max(1, questions.length)) * 100}%` }} /></div>
      </div>

      <div className="mb-5 flex flex-wrap gap-1.5">
        {questions.map((qq, i) => (
          <button key={qq.id} onClick={() => setCurrent(i)} aria-label={`Question ${i + 1}`}
            className={cn("size-10 rounded-full border font-mono text-sm font-semibold transition",
              i === current ? "border-ink bg-ink text-lime"
                : answers[qq.id]?.length ? "border-ink/30 bg-lime text-ink" : "border-black/15 bg-card text-ink-soft")}>
            {i + 1}
          </button>
        ))}
      </div>

      {q && (
        <div key={q.id} className="card animate-fade-up p-6 sm:p-8">
          <div className="flex items-start justify-between gap-4">
            <div><p className="mb-1 font-mono text-[11px] tracking-[0.14em] text-muted">QUESTION {current + 1} OF {questions.length}</p><p className="text-lg font-semibold sm:text-xl">{q.text}</p></div>
            <span className="badge-muted shrink-0">{q.points} pt{q.points > 1 ? "s" : ""}</span>
          </div>
          {q.type === "MULTIPLE" && <p className="mt-1 text-sm text-lime-ink">Select all that apply.</p>}
          <div className="mt-6 space-y-2.5">
            {q.options.map((o, oi) => {
              const on = answers[q.id]?.includes(o.id) ?? false;
              return (
                <label key={o.id} className={cn("flex cursor-pointer items-center gap-3 rounded-xl border-2 px-4 py-3.5 transition",
                  on ? "border-ink bg-lime-soft" : "border-line bg-card hover:border-ink/40")}>
                  <input type={q.type === "MULTIPLE" ? "checkbox" : "radio"} name={q.id} checked={on}
                    onChange={() => pick(q, o.id)} className="sr-only" />
                  <span className={cn("grid size-7 shrink-0 place-items-center text-xs font-bold transition",
                    q.type === "MULTIPLE" ? "rounded-md" : "rounded-full",
                    on ? "bg-ink text-lime" : "border border-line bg-paper text-muted")}>
                    {on ? <Check className="size-4" strokeWidth={3} /> : String.fromCharCode(65 + oi)}
                  </span>
                  <span className={cn(on && "font-medium text-ink")}>{o.text}</span>
                </label>
              );
            })}
          </div>
          <div className="mt-6 flex items-center justify-between">
            <button className="btn-ghost" disabled={current === 0} onClick={() => setCurrent((c) => c - 1)}><ArrowLeft className="size-4" />Previous</button>
            {current < questions.length - 1 ? (
              <button className="btn-primary" onClick={() => setCurrent((c) => c + 1)}>Next<ArrowRight className="size-4" /></button>
            ) : (
              <button className="btn-accent" disabled={submitting}
                onClick={() => {
                  const missing = questions.length - answered;
                  if (missing > 0 && !confirm(`You have ${missing} unanswered question(s). Submit anyway?`)) return;
                  submit();
                }}>
                {submitting ? <><Loader2 className="size-4 animate-spin" />Submitting…</> : <><Send className="size-4" />Submit quiz</>}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
