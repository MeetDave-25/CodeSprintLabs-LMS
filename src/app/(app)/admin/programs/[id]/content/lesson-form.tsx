"use client";
import { useActionState, useEffect, useRef, useState } from "react";
import { saveLesson } from "@/app/actions/admin";
import { FormError, FormSuccess } from "@/components/ui";

type LessonValues = {
  id: string; title: string; type: string; url: string | null; body: string; durationMin: number | null;
  language?: string | null; starterCode?: string; tests?: string;
};

const URL_HINT: Record<string, string> = {
  VIDEO: "YouTube, Vimeo, Google Drive or a direct .mp4 link. It is embedded in the lesson.",
  PDF: "Google Drive / Dropbox / direct PDF link. Drive files are previewed inline (share as “Anyone with the link”).",
  LINK: "Any website: GitHub repo, docs, Colab notebook, form…",
  TEXT: "Optional link shown under your notes.",
  CODE: "Optional link (e.g. a reference doc) shown with the challenge.",
};

const TEST_EXAMPLE: Record<string, { starter: string; tests: string; hint: string }> = {
  javascript: {
    starter: "function sum(a, b) {\n  // your code here\n}\n",
    tests: "expect(sum(2, 3)).toBe(5)\nexpect(sum(-1, 1)).toBe(0)\nexpect([sum(1, 1)]).toEqual([2])",
    hint: "One test per line. Use expect(x).toBe(y), toEqual (arrays/objects), toContain, toBeTruthy, toBeCloseTo. Lines starting with // are ignored.",
  },
  python: {
    starter: "def is_even(n):\n    # your code here\n    pass\n",
    tests: "assert is_even(4) == True\nassert is_even(7) == False\nassert is_even(0), \"zero is even\"",
    hint: "One test per line, as a Python assert. Add a message after a comma to explain failures. Lines starting with # are ignored.",
  },
};

export function LessonForm({ lesson, moduleId }: { lesson?: LessonValues; moduleId?: string }) {
  const [state, action, pending] = useActionState(saveLesson, undefined);
  const [type, setType] = useState(lesson?.type ?? "VIDEO");
  const [language, setLanguage] = useState(lesson?.language ?? "javascript");
  const ex = TEST_EXAMPLE[language] ?? TEST_EXAMPLE.javascript;
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (!lesson && state?.message) formRef.current?.reset();
  }, [state, lesson]);

  return (
    <form ref={formRef} action={action} className="space-y-3">
      {lesson && <input type="hidden" name="id" value={lesson.id} />}
      {moduleId && <input type="hidden" name="moduleId" value={moduleId} />}
      <div className="grid gap-3 sm:grid-cols-[160px_1fr_110px]">
        <div>
          <label className="label">Type</label>
          <select name="type" className="input" value={type} onChange={(e) => setType(e.target.value)}>
            <option value="VIDEO">▶ Video</option>
            <option value="PDF">📄 PDF / slides</option>
            <option value="LINK">🔗 Link</option>
            <option value="TEXT">✎ Notes</option>
            <option value="CODE">{"</>"} Coding challenge</option>
          </select>
        </div>
        <div>
          <label className="label">Title</label>
          <input name="title" className="input" required defaultValue={lesson?.title} placeholder="Session recording: Intro to React" />
        </div>
        <div>
          <label className="label">Minutes</label>
          <input name="durationMin" type="number" min={0} className="input" defaultValue={lesson?.durationMin ?? ""} />
        </div>
      </div>
      <div>
        <label className="label">Link {type === "TEXT" && <span className="text-muted">(optional)</span>}</label>
        <input name="url" type="url" className="input" defaultValue={lesson?.url ?? ""} placeholder="https://" />
        <p className="hint">{URL_HINT[type]}</p>
      </div>
      {type === "CODE" && (
        <div className="space-y-3 rounded-2xl border border-dashed border-black/20 p-4">
          <div className="flex flex-wrap items-center gap-3">
            <label className="label !mb-0" htmlFor="language">Language</label>
            <select id="language" name="language" className="input h-9 w-auto py-0" value={language} onChange={(e) => setLanguage(e.target.value)}>
              <option value="javascript">JavaScript</option>
              <option value="python">Python</option>
            </select>
            <span className="text-xs text-muted">Runs in the learner&apos;s browser: nothing to install.</span>
          </div>
          <div>
            <label className="label">Starter code</label>
            <textarea name="starterCode" rows={6} className="input font-mono text-[13px]" defaultValue={lesson?.starterCode} placeholder={ex.starter} spellCheck={false} />
          </div>
          <div>
            <label className="label">Tests</label>
            <textarea name="tests" rows={5} className="input font-mono text-[13px]" defaultValue={lesson?.tests} placeholder={ex.tests} spellCheck={false} required />
            <p className="hint">{ex.hint} Learners can see test lines, so treat this as practice, not an exam.</p>
          </div>
        </div>
      )}
      <div>
        <label className="label">{type === "CODE" ? "Instructions" : "Notes"} <span className="text-muted">(markdown{type === "CODE" ? "" : ", optional"})</span></label>
        <textarea name="body" rows={type === "TEXT" || type === "CODE" ? 8 : 3} className="input font-mono text-[13px]" defaultValue={lesson?.body}
          placeholder={"## Key points\n- …\n\n```js\nconsole.log('hello')\n```"} />
      </div>
      <FormError message={state?.error} />
      <FormSuccess message={state?.message} />
      <button className="btn-primary btn-sm" disabled={pending}>{pending ? "Saving…" : lesson ? "Save lesson" : "Add lesson"}</button>
    </form>
  );
}
