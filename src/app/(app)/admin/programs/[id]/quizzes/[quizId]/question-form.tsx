"use client";
import { useActionState, useEffect, useRef, useState } from "react";
import { saveQuestion } from "@/app/actions/admin";
import { FormError, FormSuccess } from "@/components/ui";

type QuestionValues = {
  id: string; text: string; type: "SINGLE" | "MULTIPLE" | "TRUE_FALSE"; points: number; explanation: string | null;
  options: { text: string; isCorrect: boolean }[];
};

const BLANK = Array.from({ length: 4 }, () => ({ text: "", isCorrect: false }));

export function QuestionForm({ quizId, question }: { quizId: string; question?: QuestionValues }) {
  const [state, action, pending] = useActionState(saveQuestion, undefined);
  const [type, setType] = useState<QuestionValues["type"]>(question?.type ?? "SINGLE");
  const [options, setOptions] = useState<{ text: string; isCorrect: boolean }[]>(
    question && question.type !== "TRUE_FALSE" ? question.options : BLANK,
  );
  const [tf, setTf] = useState(question?.type === "TRUE_FALSE" ? (question.options[0]?.isCorrect ? 0 : 1) : 0);
  const formRef = useRef<HTMLFormElement>(null);

  // After adding a new question, clear the form for the next one.
  const [seenState, setSeenState] = useState(state);
  if (state !== seenState) {
    setSeenState(state);
    if (!question && state?.message) setOptions(BLANK);
  }
  useEffect(() => {
    if (!question && state?.message) formRef.current?.reset();
  }, [state, question]);

  const setCorrect = (i: number) =>
    setOptions((opts) => opts.map((o, j) => ({ ...o, isCorrect: type === "MULTIPLE" ? (j === i ? !o.isCorrect : o.isCorrect) : j === i })));

  return (
    <form ref={formRef} action={action} className="space-y-3">
      <input type="hidden" name="quizId" value={quizId} />
      {question && <input type="hidden" name="id" value={question.id} />}
      <div>
        <label className="label">Question</label>
        <textarea name="text" rows={2} className="input" required defaultValue={question?.text} placeholder="What does HTML stand for?" />
      </div>
      <div className="grid grid-cols-[1fr_90px] gap-3">
        <div>
          <label className="label">Type</label>
          <select name="type" className="input" value={type}
            onChange={(e) => {
              const t = e.target.value as QuestionValues["type"];
              setType(t);
              if (t === "SINGLE") setOptions((o) => { const first = o.findIndex((x) => x.isCorrect); return o.map((x, j) => ({ ...x, isCorrect: j === first })); });
            }}>
            <option value="SINGLE">Single answer (MCQ)</option>
            <option value="MULTIPLE">Multiple answers</option>
            <option value="TRUE_FALSE">True / False</option>
          </select>
        </div>
        <div>
          <label className="label">Points</label>
          <input name="points" type="number" min={1} className="input" defaultValue={question?.points ?? 1} />
        </div>
      </div>

      {type === "TRUE_FALSE" ? (
        <div className="flex gap-2">
          {["True", "False"].map((t, i) => (
            <label key={t} className="card flex flex-1 cursor-pointer items-center gap-2 p-3 has-[:checked]:border-ok has-[:checked]:bg-ok-soft">
              <input type="radio" name="correct" value={i} checked={tf === i} onChange={() => setTf(i)} className="accent-[var(--color-ok)]" />
              {t} {tf === i && <span className="text-xs text-ok">correct</span>}
            </label>
          ))}
        </div>
      ) : (
        <div className="space-y-2">
          <p className="label">Options <span className="font-normal text-muted">(tick the correct {type === "MULTIPLE" ? "ones" : "one"})</span></p>
          {options.map((o, i) => (
            <div key={i} className="flex items-center gap-2">
              <input type={type === "MULTIPLE" ? "checkbox" : "radio"} name="correct" value={i} checked={o.isCorrect}
                onChange={() => setCorrect(i)} className="size-4 accent-[var(--color-ok)]" aria-label={`Option ${i + 1} is correct`} />
              <input name="option" className={o.isCorrect ? "input border-ok/50 bg-ok-soft" : "input"} value={o.text}
                placeholder={`Option ${String.fromCharCode(65 + i)}`}
                onChange={(e) => setOptions((opts) => opts.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)))} />
              {options.length > 2 && (
                <button type="button" className="px-2 text-muted hover:text-bad" aria-label="Remove option"
                  onClick={() => setOptions((opts) => opts.filter((_, j) => j !== i))}>✕</button>
              )}
            </div>
          ))}
          {options.length < 8 && (
            <button type="button" className="text-sm font-semibold text-brand" onClick={() => setOptions((o) => [...o, { text: "", isCorrect: false }])}>+ Add option</button>
          )}
        </div>
      )}

      <div>
        <label className="label">Explanation <span className="text-muted">(shown after submit, optional)</span></label>
        <input name="explanation" className="input" defaultValue={question?.explanation ?? ""} />
      </div>
      <FormError message={state?.error} />
      <FormSuccess message={state?.message} />
      <button className="btn-primary w-full sm:w-auto sm:btn-sm" disabled={pending}>{pending ? "Saving…" : question ? "Update question" : "Add question"}</button>
    </form>
  );
}
