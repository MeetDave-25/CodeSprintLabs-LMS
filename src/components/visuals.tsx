import {
  BookOpen, Code2, FileText, GraduationCap, Link2, NotebookPen, PlayCircle, Presentation, type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { LessonType, ProgramType } from "@/generated/prisma/enums";

/**
 * Per program type: workshops are lime, FDPs are ink (dark), courses are paper.
 * `cover` = background + text colour classes for the card/hero block.
 */
export const TYPE_META: Record<ProgramType, {
  label: string; icon: LucideIcon; cover: string; coverMuted: string; chip: string; tile: string; dark: boolean;
}> = {
  WORKSHOP: {
    label: "Workshop", icon: Presentation, dark: false,
    cover: "bg-lime text-ink", coverMuted: "text-ink/60", chip: "bg-ink text-lime", tile: "bg-lime text-ink",
  },
  FDP: {
    label: "FDP", icon: GraduationCap, dark: true,
    cover: "surface-dark text-[#f5f4ef]", coverMuted: "text-[#f5f4ef]/55", chip: "bg-lime text-ink", tile: "bg-ink text-lime",
  },
  COURSE: {
    label: "Course", icon: BookOpen, dark: false,
    cover: "bg-paper-2 text-ink", coverMuted: "text-ink/55", chip: "bg-ink text-[#f5f4ef]", tile: "bg-info-soft text-info",
  },
};

export const LESSON_META: Record<LessonType, { label: string; icon: LucideIcon; tile: string }> = {
  VIDEO: { label: "Video", icon: PlayCircle, tile: "bg-ink text-lime" },
  PDF: { label: "PDF / slides", icon: FileText, tile: "bg-paper-2 text-ink" },
  LINK: { label: "Link", icon: Link2, tile: "bg-info-soft text-info" },
  TEXT: { label: "Notes", icon: NotebookPen, tile: "bg-lime text-ink" },
  CODE: { label: "Coding challenge", icon: Code2, tile: "bg-cyan text-ink" },
};

export function LessonIcon({ type, size = "md" }: { type: LessonType; size?: "sm" | "md" }) {
  const m = LESSON_META[type];
  const Icon = m.icon;
  return (
    <span className={cn("grid shrink-0 place-items-center rounded-lg", m.tile, size === "sm" ? "size-6" : "size-8")} title={m.label}>
      <Icon className={size === "sm" ? "size-3.5" : "size-4"} />
    </span>
  );
}

export function ProgressRing({ value, size = 64, stroke = 7, light }: { value: number; size?: number; stroke?: number; light?: boolean }) {
  const v = Math.max(0, Math.min(100, value));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className={light ? "stroke-white/15" : "stroke-black/10"} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} strokeLinecap="round"
          className={light ? "stroke-lime" : v === 100 ? "stroke-[#65a30d]" : "stroke-ink"}
          strokeDasharray={c} strokeDashoffset={c - (v / 100) * c} style={{ transition: "stroke-dashoffset .6s ease" }} />
      </svg>
      <span className={cn("absolute inset-0 grid place-items-center font-bold tabular-nums", light ? "text-[#f5f4ef]" : "text-ink",
        size >= 80 ? "text-xl" : size >= 56 ? "text-sm" : "text-[10px]")}>{v}%</span>
    </div>
  );
}

const AVATAR_BG = ["bg-ink text-lime", "bg-lime text-ink", "bg-paper-2 text-ink", "bg-cyan text-ink", "bg-[#3d3c38] text-[#f5f4ef]"];

export function Avatar({ name, size = "md" }: { name: string; size?: "sm" | "md" | "lg" }) {
  const initials = name.split(/\s+/).filter((w) => /^[A-Za-z]/.test(w)).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "?";
  const bg = AVATAR_BG[[...name].reduce((n, ch) => n + ch.charCodeAt(0), 0) % AVATAR_BG.length];
  return (
    <span className={cn("grid shrink-0 place-items-center rounded-full font-bold ring-2 ring-card", bg,
      size === "sm" ? "size-7 text-[11px]" : size === "lg" ? "size-14 text-lg" : "size-9 text-xs")}>
      {initials}
    </span>
  );
}
