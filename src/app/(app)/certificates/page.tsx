import Link from "next/link";
import type { Metadata } from "next";
import { ArrowUpRight, Award, Lock } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { myCourses } from "@/lib/my-learning";
import { TYPE_META } from "@/components/visuals";
import { cn, formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Certificates" };

export default async function CertificatesPage() {
  const user = await requireUser();
  const [certs, courses] = await Promise.all([
    db.certificate.findMany({ where: { userId: user.id }, orderBy: { issuedAt: "desc" }, include: { program: { select: { title: true, type: true } } } }),
    myCourses(user.id),
  ]);
  const earnedIds = new Set(certs.map((c) => c.programId));
  const inReach = courses.inProgress.filter((c) => !earnedIds.has(c.program.id) && c.program.certificateEnabled);

  return (
    <div className="app-page max-w-5xl">
      <header className="mb-6">
        <p className="eyebrow">Activity</p>
        <h1 className="mt-1 text-2xl font-bold tracking-[-0.03em] sm:text-3xl">Certificates</h1>
        <p className="mt-1 text-sm text-muted">Every certificate has a QR code and a public link that anyone can verify.</p>
      </header>

      {certs.length === 0 ? (
        <div className="card flex flex-col items-center p-10 text-center">
          <span className="grid size-12 place-items-center rounded-2xl bg-paper-2"><Award className="size-6" /></span>
          <p className="mt-4 font-semibold">No certificates yet</p>
          <p className="mt-1 max-w-sm text-sm text-muted">Finish every lesson and quiz in a programme (and meet its attendance rule) to earn one automatically.</p>
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {certs.map((c) => {
            const meta = TYPE_META[c.program.type];
            return (
              <li key={c.id}>
                <Link href={`/certificate/${c.code}`} className="card card-hover group block overflow-hidden p-2">
                  <div className="relative rounded-[14px] border border-black/10 bg-[#fffdf7] p-5">
                    <div className="absolute inset-x-8 top-0 h-1 rounded-b-full bg-lime" />
                    <div className="flex items-center justify-between">
                      <span className={cn("badge font-mono text-[10px] tracking-wider uppercase", meta.chip)}>{meta.label}</span>
                      <ArrowUpRight className="size-4 text-muted transition group-hover:rotate-45 group-hover:text-ink" />
                    </div>
                    <p className="serif-italic mt-5 text-lg leading-none text-muted">Certificate of completion</p>
                    <p className="mt-1.5 line-clamp-2 min-h-[2.75rem] font-semibold leading-snug">{c.program.title}</p>
                    <div className="mt-4 flex items-center gap-3">
                      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-lime ring-4 ring-lime/30"><Award className="size-4" /></span>
                      <div className="min-w-0 text-xs">
                        <p className="font-mono text-ink">{c.code}</p>
                        <p className="text-muted">Issued {formatDate(c.issuedAt)}</p>
                      </div>
                    </div>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      {inReach.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-3 text-lg font-bold tracking-[-0.02em]">In reach</h2>
          <ul className="space-y-2">
            {inReach.map((c) => (
              <li key={c.enrollment.id} className="card flex items-center gap-4 p-4">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-dashed border-black/20 text-muted"><Lock className="size-4" /></span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{c.program.title}</p>
                  <div className="mt-2 flex items-center gap-3">
                    <div className="h-1.5 max-w-xs flex-1 overflow-hidden rounded-full bg-black/10"><div className="h-full rounded-full bg-ink" style={{ width: `${c.progress.percent}%` }} /></div>
                    <span className="font-mono text-xs text-muted tabular-nums">{c.progress.percent}%</span>
                  </div>
                </div>
                <Link href={c.next?.href ?? `/learn/${c.program.slug}`} className="btn-ghost btn-sm shrink-0">Continue</Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
