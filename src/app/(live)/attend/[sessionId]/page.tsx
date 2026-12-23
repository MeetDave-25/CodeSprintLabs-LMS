import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { LogoMark } from "@/components/logo";
import { formatDate } from "@/lib/utils";
import { CheckInForm } from "./check-in-form";

export const metadata: Metadata = { title: "Check in" };

export default async function AttendPage(props: PageProps<"/attend/[sessionId]">) {
  const [{ sessionId }, { t }] = await Promise.all([props.params, props.searchParams]);
  const user = await requireUser();
  const session = await db.classSession.findUnique({
    where: { id: sessionId },
    include: { program: { select: { title: true, slug: true } } },
  });
  if (!session) notFound();

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-5 py-8">
      <Link href="/dashboard" className="flex items-center gap-2 text-sm font-bold"><LogoMark />CodeSprint Labs</Link>
      <div className="my-auto py-10">
        <p className="eyebrow">Attendance · {formatDate(session.startsAt)}</p>
        <h1 className="mt-3 text-4xl leading-[1.02] font-bold tracking-[-0.04em]">{session.title}</h1>
        <p className="mt-2 text-ink-soft">{session.program.title}</p>
        <div className="card mt-8 p-5">
          <p className="text-sm text-muted">Checking in as</p>
          <p className="font-semibold">{user.name}</p>
          <CheckInForm sessionId={session.id} token={typeof t === "string" ? t : ""} programSlug={session.program.slug} />
        </div>
      </div>
    </main>
  );
}
