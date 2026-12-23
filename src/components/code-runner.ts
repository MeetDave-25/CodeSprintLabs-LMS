"use client";

export type TestResult = { name: string; pass: boolean; message?: string };
export type RunResult = { logs: string[]; results: TestResult[]; error: string | null };

export const PYODIDE_URL = "https://cdn.jsdelivr.net/pyodide/v0.28.3/full/pyodide.js";

/** Splits the staff-written test block into one test per non-empty, non-comment line. */
export function parseTests(src: string, language: string) {
  const comment = language === "python" ? "#" : "//";
  return src.split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith(comment));
}

// ───────────────────────── JavaScript: sandboxed iframe ─────────────────────────

const JS_SANDBOX = `<!doctype html><script>
window.addEventListener("message", (e) => {
  const { id, code, tests } = e.data || {};
  const logs = [];
  const fmt = (v) => { if (typeof v === "string") return v; try { return JSON.stringify(v); } catch { return String(v); } };
  const fakeConsole = { log: (...a) => logs.push(a.map(fmt).join(" ")), error: (...a) => logs.push(a.map(fmt).join(" ")), warn: (...a) => logs.push(a.map(fmt).join(" ")) };
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const expect = (actual) => ({
    toBe(exp) { if (!Object.is(actual, exp)) throw new Error("expected " + fmt(exp) + ", got " + fmt(actual)); },
    toEqual(exp) { if (!same(actual, exp)) throw new Error("expected " + fmt(exp) + ", got " + fmt(actual)); },
    toBeTruthy() { if (!actual) throw new Error("expected a truthy value, got " + fmt(actual)); },
    toBeFalsy() { if (actual) throw new Error("expected a falsy value, got " + fmt(actual)); },
    toContain(x) { if (!(actual && actual.includes && actual.includes(x))) throw new Error("expected " + fmt(actual) + " to contain " + fmt(x)); },
    toBeCloseTo(x, d = 2) { if (Math.abs(actual - x) > Math.pow(10, -d) / 2) throw new Error("expected ~" + x + ", got " + fmt(actual)); },
  });
  let results = [], error = null;
  try {
    const body = code + "\\n;return [" + tests.map((t) => "() => {" + t + "\\n}").join(",") + "];";
    const fns = new Function("expect", "console", body)(expect, fakeConsole);
    results = fns.map((f, i) => {
      try { f(); return { name: tests[i], pass: true }; }
      catch (err) { return { name: tests[i], pass: false, message: String((err && err.message) || err) }; }
    });
  } catch (err) { error = (err && err.name ? err.name + ": " : "") + String((err && err.message) || err); }
  parent.postMessage({ id, logs, results, error }, "*");
});
</script>`;

export function runJavaScript(code: string, tests: string[], timeoutMs = 4000): Promise<RunResult> {
  return new Promise((resolve) => {
    const frame = document.createElement("iframe");
    frame.setAttribute("sandbox", "allow-scripts"); // no same-origin: user code can't touch the LMS page or cookies
    frame.style.display = "none";
    frame.srcdoc = JS_SANDBOX;
    const id = Math.random().toString(36).slice(2);
    let timer: ReturnType<typeof setTimeout>;
    const done = (r: RunResult) => { clearTimeout(timer); window.removeEventListener("message", onMsg); frame.remove(); resolve(r); };
    const onMsg = (e: MessageEvent) => {
      if (e.source !== frame.contentWindow || e.data?.id !== id) return;
      done({ logs: e.data.logs ?? [], results: e.data.results ?? [], error: e.data.error ?? null });
    };
    window.addEventListener("message", onMsg);
    frame.onload = () => {
      frame.contentWindow?.postMessage({ id, code, tests }, "*");
      timer = setTimeout(() => done({ logs: [], results: [], error: `Timed out after ${timeoutMs / 1000}s. Is there an infinite loop?` }), timeoutMs);
    };
    document.body.appendChild(frame);
  });
}

// ───────────────────────── Python: Pyodide in a Web Worker ─────────────────────────

const PY_WORKER = `
importScripts("${PYODIDE_URL}");
const ready = loadPyodide();
self.onmessage = async (e) => {
  const { id, code, tests } = e.data;
  try {
    const py = await ready;
    self.postMessage({ id, status: "running" });
    py.globals.set("__code", code);
    py.globals.set("__tests", py.toPy(tests));
    const out = py.runPython(\`
import sys, io, json
__buf = io.StringIO(); __old = sys.stdout; sys.stdout = __buf
__ns = {"__name__": "__main__"}; __res = []; __err = None
try:
    exec(__code, __ns)
    for __t in __tests:
        try:
            exec(__t, __ns); __res.append({"name": __t, "pass": True})
        except AssertionError as __e:
            __res.append({"name": __t, "pass": False, "message": str(__e) or "assertion failed"})
        except Exception as __e:
            __res.append({"name": __t, "pass": False, "message": type(__e).__name__ + ": " + str(__e)})
except Exception as __e:
    __err = type(__e).__name__ + ": " + str(__e)
finally:
    sys.stdout = __old
json.dumps({"logs": __buf.getvalue().splitlines(), "results": __res, "error": __err})
\`);
    self.postMessage({ id, result: JSON.parse(out) });
  } catch (err) {
    self.postMessage({ id, result: { logs: [], results: [], error: String(err && err.message || err) } });
  }
};`;

let pyWorker: Worker | null = null;
function getPyWorker() {
  if (!pyWorker) pyWorker = new Worker(URL.createObjectURL(new Blob([PY_WORKER], { type: "text/javascript" })));
  return pyWorker;
}

/** First run downloads Python (~10 MB, cached by the browser afterwards). */
export function runPython(code: string, tests: string[], onStatus?: (s: "loading" | "running") => void, timeoutMs = 10_000): Promise<RunResult> {
  return new Promise((resolve) => {
    const worker = getPyWorker();
    const id = Math.random().toString(36).slice(2);
    let timer: ReturnType<typeof setTimeout> | undefined;
    onStatus?.("loading");
    const finish = (r: RunResult) => { clearTimeout(timer); worker.removeEventListener("message", onMsg); resolve(r); };
    const onMsg = (e: MessageEvent) => {
      if (e.data?.id !== id) return;
      if (e.data.status === "running") {
        onStatus?.("running");
        // only start the clock once Python is loaded, so a slow download isn't a "timeout"
        timer = setTimeout(() => {
          worker.terminate();
          pyWorker = null;
          finish({ logs: [], results: [], error: `Timed out after ${timeoutMs / 1000}s. Is there an infinite loop?` });
        }, timeoutMs);
      } else if (e.data.result) finish(e.data.result);
    };
    worker.addEventListener("message", onMsg);
    worker.postMessage({ id, code, tests });
  });
}
