import Link from "next/link";
import { programScope, requireStaff } from "@/lib/auth";
import { adminOverview } from "@/lib/admin-stats";
import { ActivityChart } from "@/components/activity-chart";
import { EmptyState, ProgressBar } from "@/components/ui";
import { Avatar, TYPE_META } from "@/components/visuals";
import { PROGRAM_TYPE_LABEL, cn } from "@/lib/utils";
import {
  Activity, ArrowDownRight, ArrowRight, ArrowUpRight, Award, BookOpenCheck, CheckCircle2, ClipboardList,
  FileEdit, Hourglass, Layers, Plus, QrCode, Radio, Users, type LucideIcon,
} from "lucide-react";

export const metadata = { title: "Overview" };

const ATTENTION_ICON: Record<string, { icon: LucideIcon; tile: string }> = {
  pending: { icon: Hourglass, tile: "bg-warn-soft text-warn" },
  live: { icon: QrCode, tile: "bg-lime text-ink" },
  draft: { icon: FileEdit, tile: "bg-paper-2 text-ink" },
  empty: { icon: Layers, tile: "bg-info-soft text-info" },
};

const TONE: Record<string, string> = { ok: "badge-ok", bad: "badge-bad", warn: "badge-warn", muted: "badge-muted" };

function ago(d: Date) {
  const s = Math.max(1, Math.round((Date.now() - d.getTime()) / 1000));
  if (s < 60) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  const dd = Math.round(h / 24);
  return dd < 30 ? `${dd}d ago` : d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

function Kpi({ label, value, sub, icon: Icon, now, prev, delay }: {
  label: string; value: React.ReactNode; sub: string; icon: LucideIcon; now?: number; prev?: number; delay: number;
}) {
  const hasTrend = now !== undefined && prev !== undefined && (now > 0 || prev > 0);
  const up = hasTrend && now! >= prev!;
  const pct = hasTrend ? (prev ? Math.round(((now! - prev!) / prev!) * 100) : 100) : 0;
  return (
    <div className="card card-hover animate-fade-up p-4 sm:p-5" style={{ animationDelay: `${delay}ms` }}>
      <div className="flex items-center justify-between">
        <p className="font-mono text-[10px] font-medium tracking-[0.12em] text-muted uppercase sm:text-[11px]">{label}</p>
        <span className="grid size-8 place-items-center rounded-lg bg-ink text-lime"><Icon className="size-4" /></span>
      </div>
      <p className="mt-3 text-3xl font-bold tracking-[-0.03em] tabular-nums">{value}</p>
      <div className="mt-1.5 flex items-center gap-2 text-xs">
        {hasTrend && (
          <span className={cn("inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 font-semibold", up ? "bg-ok-soft text-ok" : "bg-bad-soft text-bad")}>
            {up ? <ArrowUpRight className="size-3" /> : <ArrowDownRight className="size-3" />}{Math.abs(pct)}%
          </span>
        )}
        <span className="hidden truncate text-muted sm:inline">{sub}</span>
      </div>
    </div>
  );
}

export default async function AdminHome() {
  const user = await requireStaff();
  const { kpi, days, attention, table, feed } = await adminOverview(programScope(user));
  const first = user.name.split(" ")[0];

  return (
    <>
      <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow mb-2"><span className="size-1.5 rounded-full bg-lime ring-2 ring-ink/80" />Admin overview</p>
          <h1 className="text-2xl font-bold tracking-[-0.03em] sm:text-3xl">Welcome back, {first}</h1>
          <p className="mt-1 text-sm text-ink-soft">
            {user.role === "ADMIN" ? "Here’s what’s happening across all CodeSprint Labs programs." : "Here’s how the programs you teach are doing."}
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/admin/programs" className="btn-ghost"><Layers className="size-4" />All programs</Link>
          <Link href="/admin/programs/new" className="btn-primary"><Plus className="size-4" />New program</Link>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Kpi delay={0} label="Learners" value={kpi.learners} icon={Users} now={kpi.enroll7} prev={kpi.enrollPrev7} sub={`${kpi.enroll7} new enrollment${kpi.enroll7 === 1 ? "" : "s"} this week`} />
        <Kpi delay={60} label="Lessons done · 7d" value={kpi.lessons7} icon={BookOpenCheck} now={kpi.lessons7} prev={kpi.lessonsPrev7} sub="vs previous 7 days" />
        <Kpi delay={120} label="Quiz pass rate" value={`${kpi.passRate}%`} icon={ClipboardList} sub={`${kpi.attempts} attempts · avg ${kpi.avgScore}%`} />
        <Kpi delay={180} label="Certificates" value={kpi.certs} icon={Award} sub={kpi.certs7 ? `${kpi.certs7} issued this week` : `${kpi.published}/${kpi.programs} programs live`} />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <section className="card min-w-0 animate-fade-up overflow-hidden" style={{ animationDelay: "120ms" }}>
          <div className="panel-title">
            <span className="flex items-center gap-2"><Activity className="size-4" />Learning activity</span>
            <span className="font-mono text-[11px] font-normal text-muted">Last 14 days · IST</span>
          </div>
          <div className="p-5"><ActivityChart days={days} /></div>
        </section>

        <section className="card min-w-0 animate-fade-up overflow-hidden" style={{ animationDelay: "180ms" }}>
          <div className="panel-title">
            <span className="flex items-center gap-2"><Radio className="size-4" />Needs attention</span>
            {attention.length > 0 && <span className="badge-warn">{attention.length}</span>}
          </div>
          {attention.length === 0 ? (
            <div className="flex flex-col items-center px-5 py-10 text-center">
              <span className="grid size-11 place-items-center rounded-xl bg-lime text-ink"><CheckCircle2 className="size-5" /></span>
              <p className="mt-3 font-semibold">All caught up</p>
              <p className="text-sm text-muted">No pending requests, drafts or open sessions.</p>
            </div>
          ) : (
            <ul className="max-h-[300px] divide-y divide-line overflow-y-auto">
              {attention.map((a) => {
                const M = ATTENTION_ICON[a.kind];
                return (
                  <li key={a.id}>
                    <Link href={a.href} className="group flex items-center gap-3 px-5 py-3 transition-colors hover:bg-paper-2/60">
                      <span className={cn("grid size-9 shrink-0 place-items-center rounded-lg", M.tile)}><M.icon className="size-4" /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">{a.title}</span>
                        <span className="block truncate text-xs text-muted">{a.sub}</span>
                      </span>
                      <span className="flex shrink-0 items-center gap-1 text-xs font-semibold text-ink-soft group-hover:text-ink">
                        {a.action}<ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <section className="card min-w-0 animate-fade-up overflow-hidden" style={{ animationDelay: "240ms" }}>
          <div className="panel-title">
            <span className="flex items-center gap-2"><Layers className="size-4" />Programs</span>
            <Link href="/admin/programs" className="text-xs font-medium text-muted hover:text-ink">View all →</Link>
          </div>
          {table.length === 0 ? (
            <div className="p-5"><EmptyState title="No programs yet" body="Create your first workshop, FDP or course." action={{ href: "/admin/programs/new", label: "Create program" }} /></div>
          ) : (
            <div className="overflow-x-auto">
              <table className="table table-cards sm:min-w-[640px]">
                <thead><tr><th>Program</th><th>Status</th><th>Content</th><th>Learners</th><th className="w-44">Completion</th></tr></thead>
                <tbody>
                  {table.slice(0, 8).map((p) => {
                    const M = TYPE_META[p.type];
                    const rate = p.active ? Math.round((p.done / p.active) * 100) : 0;
                    return (
                      <tr key={p.id} className="transition-colors hover:bg-paper-2/50">
                        <td>
                          <Link href={`/admin/programs/${p.id}`} className="group flex items-center gap-3">
                            <span className={`icon-tile size-9 ${M.tile}`}><M.icon className="size-4" /></span>
                            <span className="min-w-0">
                              <span className="block max-w-[260px] truncate font-medium group-hover:underline">{p.title}</span>
                              <span className="text-xs text-muted">{PROGRAM_TYPE_LABEL[p.type]}</span>
                            </span>
                          </Link>
                        </td>
                        <td>{p.published ? <span className="badge-ok">Live</span> : <span className="badge-muted">Draft</span>}</td>
                        <td className="text-xs whitespace-nowrap text-ink-soft tabular-nums">{p.lessons} lesson{p.lessons === 1 ? "" : "s"} · {p.quizzes} quiz{p.quizzes === 1 ? "" : "zes"}</td>
                        <td className="tabular-nums">{p.active}</td>
                        <td>
                          {p.active ? (
                            <div className="flex items-center gap-2">
                              <ProgressBar value={rate} className="h-1.5" />
                              <span className="w-9 text-right font-mono text-xs tabular-nums">{rate}%</span>
                            </div>
                          ) : <span className="text-xs text-muted">No learners</span>}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="card min-w-0 animate-fade-up overflow-hidden" style={{ animationDelay: "300ms" }}>
          <div className="panel-title"><span className="flex items-center gap-2"><Activity className="size-4" />Recent activity</span></div>
          {feed.length === 0 ? (
            <p className="p-5 text-sm text-muted">Nothing yet. Activity shows up as learners join and take quizzes.</p>
          ) : (
            <ul className="divide-y divide-line">
              {feed.map((f) => (
                <li key={f.id} className="flex items-center gap-3 px-5 py-3 text-sm">
                  <Avatar name={f.who} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate"><b className="font-semibold">{f.who}</b> <span className="text-ink-soft">{f.text}</span></p>
                    <p className="text-xs text-muted">{ago(f.at)}</p>
                  </div>
                  <span className={TONE[f.tone]}>{f.tag}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
