import Link from "next/link";
import { Inbox, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export function ProgressBar({ value, className }: { value: number; className?: string }) {
  const v = Math.max(0, Math.min(100, value));
  return (
    <div className={cn("h-2 w-full overflow-hidden rounded-full bg-black/10", className)}
      role="progressbar" aria-valuenow={v} aria-valuemin={0} aria-valuemax={100}>
      <div className={cn("bar-fill h-full rounded-full", v === 100 ? "bg-ok" : "bg-ink")} style={{ width: `${v}%` }} />
    </div>
  );
}

/** Title with an optional serif-italic highlighted word: title="Your" highlight="programs." */
export function PageHeader({
  eyebrow, title, highlight, description, actions,
}: {
  eyebrow?: string; title: string; highlight?: string; description?: React.ReactNode; actions?: React.ReactNode; icon?: LucideIcon;
}) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow && <p className="eyebrow mb-3"><span className="size-1.5 rounded-full bg-lime ring-2 ring-ink/80" />{eyebrow}</p>}
        <h1 className="text-3xl font-bold tracking-[-0.03em] sm:text-4xl">
          {title}{highlight && <> <span className="hl">{highlight}</span></>}
        </h1>
        {description && <p className="mt-2 max-w-2xl text-ink-soft">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function EmptyState({
  title, body, action, icon: Icon = Inbox,
}: {
  title: string; body?: string; action?: { href: string; label: string }; icon?: LucideIcon;
}) {
  return (
    <div className="card flex flex-col items-center px-6 py-14 text-center">
      <div className="mb-4 grid size-14 place-items-center rounded-2xl bg-ink text-lime">
        <Icon className="size-6" />
      </div>
      <h3 className="text-lg font-semibold">{title}</h3>
      {body && <p className="mt-1 max-w-md text-sm text-muted">{body}</p>}
      {action && <Link href={action.href} className="btn-primary mt-6">{action.label}</Link>}
    </div>
  );
}

const STAT_TONES = {
  brand: "bg-ink text-lime",
  ok: "bg-lime text-ink",
  warn: "bg-warn-soft text-warn",
  info: "bg-info-soft text-info",
  pink: "bg-paper-2 text-ink",
} as const;

export function Stat({
  label, value, sub, icon: Icon, tone = "brand",
}: {
  label: string; value: React.ReactNode; sub?: string; icon?: LucideIcon; tone?: keyof typeof STAT_TONES;
}) {
  return (
    <div className="card p-4 sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <p className="font-mono text-[10px] font-medium tracking-[0.16em] text-muted uppercase sm:text-[11px]">{label}</p>
        {Icon && <span className={cn("hidden size-8 place-items-center rounded-lg sm:grid", STAT_TONES[tone])}><Icon className="size-4" /></span>}
      </div>
      <p className="mt-2 text-3xl font-bold tracking-[-0.03em] tabular-nums sm:text-4xl">{value}</p>
      {sub && <p className="mt-1 hidden text-xs text-muted sm:block">{sub}</p>}
    </div>
  );
}

export function FormError({ message }: { message?: string | null }) {
  if (!message) return null;
  return <p className="animate-fade-up rounded-xl border border-bad/20 bg-bad-soft px-3.5 py-2.5 text-sm text-bad" role="alert">{message}</p>;
}

export function FormSuccess({ message }: { message?: string | null }) {
  if (!message) return null;
  return <p className="animate-fade-up rounded-xl border border-ok/20 bg-ok-soft px-3.5 py-2.5 text-sm text-ok" role="status">✓ {message}</p>;
}
