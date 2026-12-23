"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowLeft, Award, BarChart3, BookOpen, Building2, Compass, Layers, LayoutDashboard, Menu, PlusCircle, Radio, Settings2, Trophy, Users, X,
  type LucideIcon,
} from "lucide-react";
import { LogoMark } from "@/components/logo";
import { cn } from "@/lib/utils";

const ICONS = {
  dashboard: LayoutDashboard, courses: BookOpen, explore: Compass, live: Radio,
  leaderboard: Trophy, certificates: Award, admin: Settings2, college: BarChart3,
  programs: Layers, newProgram: PlusCircle, users: Users, colleges: Building2, back: ArrowLeft,
} satisfies Record<string, LucideIcon>;

export type NavItem = { href: string; label: string; icon: keyof typeof ICONS; badge?: string };
export type NavGroup = { title: string; items: NavItem[] };

function isActive(path: string, href: string) {
  if (href === "/dashboard" || href === "/admin") return path === href;
  if (href === "/admin/programs") return path.startsWith(href) && !path.startsWith("/admin/programs/new");
  if (href === "/courses") return path === "/courses" || path.startsWith("/learn/");
  return path === href || path.startsWith(`${href}/`);
}

/** Lesson and quiz screens are "focus mode": the sidebar shrinks to an icon rail. */
const isFocus = (path: string) => path.startsWith("/learn/");
const isAdmin = (path: string) => path === "/admin" || path.startsWith("/admin/");

/** Under /admin the sidebar shows the admin navigation instead of the learner one. */
function useGroups(groups: NavGroup[], adminGroups?: NavGroup[]) {
  const path = usePathname();
  return adminGroups && isAdmin(path) ? adminGroups : groups;
}

function NavList({ groups, rail, onNavigate }: { groups: NavGroup[]; rail: boolean; onNavigate?: () => void }) {
  const path = usePathname();
  return (
    <nav className="space-y-6">
      {groups.map((g) => (
        <div key={g.title}>
          {rail ? <div className="mx-auto mb-2 h-px w-6 bg-black/10" /> : (
            <p className="mb-1.5 px-3 font-mono text-[10px] font-medium tracking-[0.16em] text-muted uppercase">{g.title}</p>
          )}
          <ul className="space-y-0.5">
            {g.items.map((item) => {
              const Icon = ICONS[item.icon];
              const active = isActive(path, item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    title={rail ? item.label : undefined}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "group relative flex items-center gap-3 rounded-xl text-sm font-medium transition",
                      rail ? "mx-auto size-11 justify-center" : "px-3 py-2.5",
                      active ? "bg-ink text-[#f5f4ef]" : "text-ink-soft hover:bg-paper hover:text-ink",
                    )}
                  >
                    <Icon className={cn("size-[18px] shrink-0", active ? "text-lime" : "text-muted group-hover:text-ink")} />
                    {!rail && <span className="flex-1 truncate">{item.label}</span>}
                    {!rail && item.badge && (
                      <span className={cn("rounded-full px-1.5 py-0.5 font-mono text-[10px] font-semibold",
                        active ? "bg-lime text-ink" : "bg-paper-2 text-ink-soft")}>{item.badge}</span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

/** Desktop sidebar. `footer` is the server-rendered user card (full and compact versions). */
export function AppSidebar({ groups, adminGroups, footer, footerRail }: { groups: NavGroup[]; adminGroups?: NavGroup[]; footer: React.ReactNode; footerRail: React.ReactNode }) {
  const path = usePathname();
  const rail = isFocus(path);
  const shown = useGroups(groups, adminGroups);
  const admin = Boolean(adminGroups) && isAdmin(path);
  return (
    <aside
      className={cn(
        "no-print sticky top-0 hidden h-screen shrink-0 flex-col border-r border-black/10 bg-card transition-[width] duration-200 lg:flex",
        rail ? "w-[76px]" : "w-64",
      )}
    >
      <Link href="/dashboard" className={cn("flex h-16 shrink-0 items-center gap-2.5 border-b border-black/10", rail ? "justify-center" : "px-5")}>
        <LogoMark />
        {!rail && (
          <span className="leading-none">
            <span className="block text-[15px] font-bold tracking-[-0.02em]">CodeSprint Labs</span>
            <span className={cn("font-mono text-[10px] tracking-[0.16em] uppercase", admin ? "text-lime-ink" : "text-muted")}>{admin ? "Admin panel" : "Learning hub"}</span>
          </span>
        )}
      </Link>
      <div className={cn("flex-1 overflow-y-auto py-5", rail ? "px-2" : "px-3")}>
        <NavList groups={shown} rail={rail} />
      </div>
      <div className={cn("shrink-0 border-t border-black/10", rail ? "p-2" : "p-3")}>{rail ? footerRail : footer}</div>
    </aside>
  );
}

type Tab = { href: string; label: string; icon: keyof typeof ICONS; primary?: boolean };

function tabsFor(admin: boolean, adminGroups?: NavGroup[]): Tab[] {
  if (admin) {
    const canPeople = adminGroups?.some((g) => g.items.some((i) => i.href === "/admin/users"));
    return [
      { href: "/admin", label: "Overview", icon: "dashboard" },
      { href: "/admin/programs", label: "Programs", icon: "programs" },
      { href: "/admin/programs/new", label: "New", icon: "newProgram", primary: true },
      canPeople ? { href: "/admin/users", label: "Users", icon: "users" } : { href: "/dashboard", label: "Learning", icon: "back" },
    ];
  }
  return [
    { href: "/dashboard", label: "Home", icon: "dashboard" },
    { href: "/courses", label: "Courses", icon: "courses" },
    { href: "/play", label: "Live quiz", icon: "live", primary: true },
    { href: "/leaderboard", label: "Ranks", icon: "leaderboard" },
  ];
}

/** Phone / tablet: app-style bottom tab bar, plus a "More" drawer with the full navigation. */
export function MobileNav({ groups, adminGroups, footer }: { groups: NavGroup[]; adminGroups?: NavGroup[]; footer: React.ReactNode }) {
  const shown = useGroups(groups, adminGroups);
  const [open, setOpen] = useState(false);
  const path = usePathname();
  const [seenPath, setSeenPath] = useState(path);
  if (path !== seenPath) {
    setSeenPath(path);
    setOpen(false);
  }
  const admin = Boolean(adminGroups) && isAdmin(path);
  const tabs = tabsFor(admin, adminGroups);

  return (
    <>
      <nav aria-label="Main"
        className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-black/10 bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
        <ul className="mx-auto grid h-16 max-w-lg grid-cols-5 items-center px-1">
          {tabs.map((t) => {
            const Icon = ICONS[t.icon];
            const active = isActive(path, t.href);
            if (t.primary) {
              return (
                <li key={t.href} className="flex justify-center">
                  <Link href={t.href} aria-label={t.label}
                    className="-mt-6 flex flex-col items-center gap-1 text-[10px] font-semibold text-ink">
                    <span className="grid size-13 place-items-center rounded-2xl bg-lime text-ink shadow-[0_6px_16px_-4px_rgba(5,5,5,0.35)] ring-4 ring-paper transition active:scale-95">
                      <Icon className="size-6" />
                    </span>
                    {t.label}
                  </Link>
                </li>
              );
            }
            return (
              <li key={t.href}>
                <Link href={t.href} aria-current={active ? "page" : undefined}
                  className={cn("flex flex-col items-center gap-1 py-1.5 text-[10px] font-medium transition active:scale-95",
                    active ? "text-ink" : "text-muted")}>
                  <span className={cn("grid h-7 w-12 place-items-center rounded-full transition-colors", active && "bg-ink text-lime")}>
                    <Icon className="size-[18px]" />
                  </span>
                  {t.label}
                </Link>
              </li>
            );
          })}
          <li>
            <button type="button" onClick={() => setOpen(true)} aria-label="More" aria-expanded={open}
              className={cn("flex w-full flex-col items-center gap-1 py-1.5 text-[10px] font-medium transition active:scale-95", open ? "text-ink" : "text-muted")}>
              <span className={cn("grid h-7 w-12 place-items-center rounded-full", open && "bg-ink text-lime")}><Menu className="size-[18px]" /></span>
              More
            </button>
          </li>
        </ul>
      </nav>

      {open && createPortal(
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <button type="button" aria-label="Close menu" className="absolute inset-0 bg-ink/40 backdrop-blur-[2px]" onClick={() => setOpen(false)} />
          <div className="absolute inset-x-0 bottom-0 flex max-h-[85dvh] animate-sheet-up flex-col rounded-t-[28px] bg-card pb-[env(safe-area-inset-bottom)] shadow-2xl">
            <div className="flex justify-center pt-2.5"><span className="h-1 w-10 rounded-full bg-black/15" /></div>
            <div className="flex items-center justify-between px-5 pt-2 pb-3">
              <span className="flex items-center gap-2.5"><LogoMark /><span className="font-bold tracking-[-0.02em]">{admin ? "Admin panel" : "Menu"}</span></span>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close menu" className="grid size-10 place-items-center rounded-full bg-paper">
                <X className="size-5" />
              </button>
            </div>
            <div className="border-b border-black/10 px-3 pb-3">{footer}</div>
            <div className="flex-1 overflow-y-auto overscroll-contain px-3 py-4">
              <NavList groups={shown} rail={false} onNavigate={() => setOpen(false)} />
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
