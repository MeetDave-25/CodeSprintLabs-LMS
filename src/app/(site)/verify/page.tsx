import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SearchCheck, ShieldCheck, XCircle } from "lucide-react";

export const metadata: Metadata = { title: "Verify certificate" };

async function go(formData: FormData) {
  "use server";
  const code = String(formData.get("code") ?? "").trim().toUpperCase();
  if (code) redirect(`/certificate/${encodeURIComponent(code)}`);
}

export default async function VerifyPage(props: PageProps<"/verify">) {
  const { invalid } = await props.searchParams;
  return (
    <div className="container-x py-16">
      <div className="mx-auto max-w-xl text-center">
        <span className="mx-auto grid size-16 place-items-center rounded-2xl bg-ink text-lime">
          <ShieldCheck className="size-8" />
        </span>
        <h1 className="mt-6 text-4xl font-bold tracking-[-0.04em] sm:text-5xl">Verify a <span className="hl">certificate.</span></h1>
        <p className="mt-3 text-ink-soft">Enter the code printed on a CodeSprint Labs certificate to confirm it is genuine.</p>
        <form action={go} className="mt-8 flex gap-2 rounded-full border border-black/15 bg-card p-1.5 shadow-[var(--shadow-soft)]">
          <input name="code" className="w-full rounded-full bg-transparent px-4 py-2.5 font-mono tracking-wider uppercase outline-none" placeholder="CSL-XXXX-XXXX" required />
          <button className="btn-primary shrink-0 px-5"><SearchCheck className="size-4" />Verify</button>
        </form>
        {invalid && (
          <p className="mt-4 flex items-center justify-center gap-2 rounded-xl border border-bad/20 bg-bad-soft px-4 py-3 text-sm text-bad">
            <XCircle className="size-4" />No certificate found with code <b className="font-mono">{String(invalid)}</b>.
          </p>
        )}
      </div>
    </div>
  );
}
