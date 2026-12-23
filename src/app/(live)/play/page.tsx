import Link from "next/link";
import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { LogoMark } from "@/components/logo";
import { PinForm } from "./pin-form";

export const metadata: Metadata = { title: "Join live quiz" };

export default async function PlayPage() {
  const user = await requireUser();
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-5 py-8">
      <Link href="/dashboard" className="flex items-center gap-2 text-sm font-bold"><LogoMark />CodeSprint Labs</Link>
      <div className="my-auto py-10">
        <p className="eyebrow">Live quiz · hi {user.name.split(" ")[0]}</p>
        <h1 className="mt-3 text-5xl leading-[0.98] font-bold tracking-[-0.045em]">Enter the <span className="hl">game PIN.</span></h1>
        <p className="mt-3 text-ink-soft">It&apos;s the 6-digit number on the projector.</p>
        <PinForm />
      </div>
    </main>
  );
}
