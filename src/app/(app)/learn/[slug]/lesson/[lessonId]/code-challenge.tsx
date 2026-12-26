"use client";
import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { ArrowRight, Check, Loader2, Play, RotateCcw, Terminal, X } from "lucide-react";
import { parseTests, runJavaScript, runPython, type RunResult } from "@/components/code-runner";
import { completeCodeLesson } from "@/app/actions/learn";
import { cn } from "@/lib/utils";

type Props = {
  lessonId: string;
  language: "javascript" | "python";
  starter: string;
  tests: string;
  saved: string | null;
  done: boolean;
  canSave: boolean;
  nextHref: string;
};

export function CodeChallenge({ lessonId, language, starter, tests, saved, done, canSave, nextHref }: Props) {
  const [code, setCode] = useState(saved ?? starter);
  const [result, setResult] = useState<RunResult | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "running">("idle");
  const [passed, setPassed] = useState(done);
  const [saving, startSave] = useTransition();
  const ta = useRef<HTMLTextAreaElement>(null);
  const testList = parseTests(tests, language);

  async function run() {
    setStatus(language === "python" ? "loading" : "running");
    const r = language === "python"
      ? await runPython(code, testList, (s) => setStatus(s))
      : await runJavaScript(code, testList);
    setResult(r);
    setStatus("idle");
    const allPass = !r.error && r.results.length > 0 && r.results.every((t) => t.pass);
    if (allPass && canSave) {
      startSave(async () => {
        const res = await completeCodeLesson(lessonId, code);
        if (res.ok) setPassed(true);
      });
    }
  }

  // Tab inserts spaces; Ctrl/Cmd+Enter runs.
  function onKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); run(); return; }
    if (e.key !== "Tab") return;
    e.preventDefault();
    const el = e.currentTarget;
    const { selectionStart: a, selectionEnd: b } = el;
    const indent = language === "python" ? "    " : "  ";
    const next = code.slice(0, a) + indent + code.slice(b);
    setCode(next);
    requestAnimationFrame(() => { el.selectionStart = el.selectionEnd = a + indent.length; });
  }

  const passCount = result?.results.filter((t) => t.pass).length ?? 0;
  const lines = code.split("\n").length;
  const busy = status !== "idle";

  return (
    <div className="mt-6 space-y-4">
      <div className="overflow-hidden rounded-[20px] bg-ink text-[#f5f4ef] shadow-[var(--shadow-lift)]">
        <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-2.5">
          <p className="font-mono text-[11px] tracking-[0.14em] text-[#f5f4ef]/50 uppercase">
            <span className="mr-2 inline-block size-1.5 rounded-full bg-lime align-middle" />{language === "python" ? "main.py" : "main.js"}
          </p>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => { if (confirm("Reset your code to the starter template?")) { setCode(starter); setResult(null); } }}
              className="btn-glass btn-sm"><RotateCcw className="size-3.5" />Reset</button>
            <button type="button" onClick={run} disabled={busy} className="btn-accent btn-sm">
              {busy ? <Loader2 className="size-3.5 animate-spin" /> : <Play className="size-3.5" />}
              {status === "loading" ? "Loading Python…" : status === "running" ? "Running…" : "Run tests"}
            </button>
          </div>
        </div>
        <div className="flex max-h-[60vh] overflow-auto font-mono text-[13.5px] leading-6">
          <pre aria-hidden className="shrink-0 py-3 pr-3 pl-4 text-right text-[#f5f4ef]/25 select-none">
            {Array.from({ length: lines }, (_, i) => i + 1).join("\n")}
          </pre>
          <textarea ref={ta} value={code} onChange={(e) => setCode(e.target.value)} onKeyDown={onKeyDown}
            spellCheck={false} autoCapitalize="off" autoCorrect="off" aria-label="Code editor" wrap="off"
            className="min-h-64 flex-1 resize-none bg-transparent py-3 pr-4 text-[#f5f4ef] caret-lime outline-none"
            style={{ height: `${Math.max(16, lines + 2) * 1.5}rem` }} />
        </div>
        <p className="border-t border-white/10 px-4 py-2 font-mono text-[10px] tracking-wider text-[#f5f4ef]/35 uppercase"><span className="sm:hidden">Tap Run to test your code</span><span className="hidden sm:inline">Ctrl + Enter to run · Tab to indent</span></p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_1fr]">
        <section className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
            <h3 className="text-sm font-semibold">Tests</h3>
            {result && !result.error && (
              <span className={cn("font-mono text-xs tabular-nums", passCount === testList.length ? "text-ok" : "text-muted")}>{passCount}/{testList.length} passing</span>
            )}
          </div>
          <ul className="divide-y divide-line">
            {testList.map((t, i) => {
              const r = result?.results[i];
              return (
                <li key={i} className="flex gap-3 px-4 py-2.5">
                  <span className={cn("mt-0.5 grid size-5 shrink-0 place-items-center rounded-full",
                    !r ? "border border-dashed border-black/25" : r.pass ? "bg-ink text-lime" : "bg-bad text-white")}>
                    {r && (r.pass ? <Check className="size-3" strokeWidth={3} /> : <X className="size-3" strokeWidth={3} />)}
                  </span>
                  <div className="min-w-0">
                    <code className="block truncate font-mono text-xs">{t}</code>
                    {r && !r.pass && r.message && <p className="mt-0.5 text-xs text-bad">{r.message}</p>}
                  </div>
                </li>
              );
            })}
          </ul>
          {result?.error && <p className="border-t border-line bg-bad-soft px-4 py-2.5 font-mono text-xs text-bad">{result.error}</p>}
        </section>

        <section className="card overflow-hidden">
          <h3 className="flex items-center gap-2 border-b border-line px-4 py-2.5 text-sm font-semibold"><Terminal className="size-4" />Output</h3>
          <pre className="max-h-64 min-h-24 overflow-auto px-4 py-3 font-mono text-xs whitespace-pre-wrap text-ink-soft">
            {result ? (result.logs.length ? result.logs.join("\n") : "(no output: use console.log / print to debug)") : "Run your code to see output here."}
          </pre>
        </section>
      </div>

      {passed && (
        <div className="flex flex-col gap-3 rounded-[20px] bg-lime p-5 text-ink sm:flex-row sm:items-center sm:justify-between">
          <p className="text-lg font-bold tracking-[-0.02em]">{saving ? "Saving your solution…" : <>All tests pass. <span className="serif-italic font-normal">Challenge complete.</span></>}</p>
          <Link href={nextHref} className="btn-primary">Continue <ArrowRight className="size-4" /></Link>
        </div>
      )}
      {!canSave && <p className="text-xs text-muted">Preview mode: results aren&apos;t saved.</p>}
    </div>
  );
}
