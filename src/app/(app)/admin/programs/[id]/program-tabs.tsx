"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarCheck, ClipboardList, Layers, Settings, Users } from "lucide-react";
import { cn } from "@/lib/utils";

export function ProgramTabs({ id }: { id: string }) {
  const path = usePathname();
  const base = `/admin/programs/${id}`;
  const tabs = [
    { href: `${base}/content`, label: "Content", icon: Layers },
    { href: `${base}/quizzes`, label: "Quizzes", icon: ClipboardList },
    { href: `${base}/learners`, label: "Learners", icon: Users },
    { href: `${base}/attendance`, label: "Attendance", icon: CalendarCheck },
    { href: base, label: "Settings", icon: Settings, exact: true },
  ];
  return (
    <div className="mb-6 flex gap-1 overflow-x-auto rounded-b-[20px] border border-t border-black/10 bg-card px-3">
      {tabs.map((t) => {
        const active = t.exact ? path === t.href : path.startsWith(t.href);
        return (
          <Link key={t.href} href={t.href} aria-current={active ? "page" : undefined}
            className={cn("relative flex items-center gap-2 px-3 py-3 text-sm font-medium whitespace-nowrap transition-colors",
              "after:absolute after:inset-x-2 after:bottom-0 after:h-[3px] after:rounded-t-full after:transition-colors",
              active ? "text-ink after:bg-ink" : "text-muted hover:text-ink after:bg-transparent hover:after:bg-black/10")}>
            <t.icon className={cn("size-4", active && "text-ink")} />{t.label}
          </Link>
        );
      })}
    </div>
  );
}
