import Link from "next/link";
import { ArrowUpRight, Clock, Layers, MapPin, Users } from "lucide-react";
import { AUDIENCE_SHORT, MODE_LABEL, formatDate, cn, plural } from "@/lib/utils";
import { TYPE_META } from "@/components/visuals";
import type { ProgramType, Audience, DeliveryMode } from "@/generated/prisma/enums";

export type ProgramCardData = {
  slug: string;
  title: string;
  tagline: string | null;
  type: ProgramType;
  audience: Audience;
  mode: DeliveryMode;
  level: string | null;
  durationText: string | null;
  startDate: Date | null;
  _count?: { modules: number; quizzes: number };
};

export function ProgramCard({ p, href, footer }: { p: ProgramCardData; href?: string; footer?: React.ReactNode }) {
  const meta = TYPE_META[p.type];
  return (
    <Link href={href ?? `/programs/${p.slug}`} className="card card-hover group flex flex-col overflow-hidden p-2">
      {/* typographic cover: type + date, no stock art */}
      <div className={cn("relative flex h-32 flex-col justify-between overflow-hidden rounded-[14px] p-4", meta.cover)}>
        <div className="flex items-center justify-between">
          <span className={cn("badge font-mono tracking-wider uppercase", meta.chip)}>{meta.label}</span>
          <span className={cn("grid size-8 place-items-center rounded-full transition group-hover:rotate-45",
            meta.dark ? "bg-lime text-ink" : "bg-ink text-lime")}>
            <ArrowUpRight className="size-4" />
          </span>
        </div>
        <div className="flex items-end justify-between gap-3">
          <p className="serif-italic text-[28px] leading-none">{p.level ?? MODE_LABEL[p.mode]}</p>
          {p.startDate && (
            <p className={cn("text-right font-mono text-[11px] leading-tight tracking-wider uppercase", meta.coverMuted)}>
              starts<br />{formatDate(p.startDate)}
            </p>
          )}
        </div>
      </div>
      <div className="flex flex-1 flex-col px-3 pt-4 pb-3">
        <h3 className="text-[17px] leading-snug font-semibold tracking-[-0.01em] group-hover:underline group-hover:decoration-lime group-hover:decoration-2 group-hover:underline-offset-4">{p.title}</h3>
        {p.tagline && <p className="mt-1.5 line-clamp-2 text-sm text-muted">{p.tagline}</p>}
        <div className="mt-4 flex flex-wrap gap-1.5 text-xs">
          <span className="badge-muted"><Users className="size-3" />{AUDIENCE_SHORT[p.audience]}</span>
          <span className="badge-muted"><MapPin className="size-3" />{MODE_LABEL[p.mode]}</span>
          {p.durationText && <span className="badge-muted"><Clock className="size-3" />{p.durationText}</span>}
        </div>
        <div className="mt-auto pt-4">
          {footer ?? (
            p._count && (
              <div className="flex items-center justify-between border-t border-dashed border-black/15 pt-3 font-mono text-[11px] tracking-wider text-muted uppercase">
                <span className="flex items-center gap-1.5"><Layers className="size-3.5" />{plural(p._count.modules, "module")}</span>
                <span>{plural(p._count.quizzes, "quiz")}</span>
              </div>
            )
          )}
        </div>
      </div>
    </Link>
  );
}
