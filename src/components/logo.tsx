import Link from "next/link";
import { cn } from "@/lib/utils";

/** The CodeSprint Labs mark (same glyph as codesprintlabs.com). */
export function LogoMark({ className, inverted }: { className?: string; inverted?: boolean }) {
  return (
    <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-[9px]", inverted ? "bg-lime text-ink" : "bg-ink text-lime", className)}>
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true">
        <path d="M9 7l-5 5 5 5" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M13 8h7M13 12h5M13 16h3" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
      </svg>
    </span>
  );
}

export function Logo({ href = "/", light }: { href?: string; light?: boolean }) {
  return (
    <Link href={href} className="flex shrink-0 items-center gap-2.5 whitespace-nowrap">
      <LogoMark inverted={light} />
      <span className={cn("hidden text-[16px] font-bold tracking-[-0.01em] min-[400px]:inline", light ? "text-[#f5f4ef]" : "text-ink")}>
        CodeSprint Labs
      </span>
      <span className={cn("hidden rounded-full px-2 py-0.5 font-mono text-[10px] font-medium tracking-[0.14em] uppercase sm:inline",
        light ? "border border-white/15 text-white/60" : "border border-black/15 text-muted")}>
        Learn
      </span>
    </Link>
  );
}
