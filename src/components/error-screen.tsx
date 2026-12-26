"use client";
import { useEffect, useTransition } from "react";
import { Loader2, RotateCw, TriangleAlert } from "lucide-react";

/** Shown by the error.tsx files when a page fails to load, e.g. the database can't be reached. */
export function ErrorScreen({ error, retry }: { error: unknown; retry: () => void }) {
  const [pending, start] = useTransition();
  useEffect(() => { console.error(error); }, [error]);
  const digest = error instanceof Error && "digest" in error ? String(error.digest) : null;
  return (
    <section role="alert" className="mx-auto flex min-h-[65vh] w-full max-w-md flex-col items-center justify-center px-5 py-12 text-center">
      <span className="grid size-16 place-items-center rounded-2xl bg-ink text-lime"><TriangleAlert className="size-7" /></span>
      <h1 className="mt-6 text-2xl font-bold tracking-[-0.03em] sm:text-3xl">This page didn’t load</h1>
      <p className="mt-2 text-ink-soft">We couldn’t reach the server. Wait a few seconds, then try again.</p>
      <button type="button" disabled={pending} onClick={() => start(() => retry())} className="btn-primary btn-lg mt-8 w-full sm:w-auto">
        {pending ? <><Loader2 className="size-4 animate-spin" />Trying…</> : <><RotateCw className="size-4" />Try again</>}
      </button>
      {/* a plain link does a full reload, which also recovers from a stale page */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a href="/" className="mt-4 p-2 text-sm font-semibold underline-offset-4 hover:underline">Go to home</a>
      {digest && <p className="mt-6 font-mono text-[11px] text-muted">Error code {digest}</p>}
    </section>
  );
}
