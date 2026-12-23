"use client";
import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowLeft, Award, BarChart3, BookOpen, Building2, Compass, Home, Layers, LayoutDashboard, LogIn, Menu, PlusCircle, Radio, Settings2, ShieldCheck, Trophy, Users, X,
  type LucideIcon,
} from "lucide-react";
import { LogoMark } from "@/components/logo";
import { cn } from "@/lib/utils";

const ICONS = {
  dashboard: LayoutDashboard, courses: BookOpen, explore: Compass, live: Radio,
  leaderboard: Trophy, certificates: Award, admin: Settings2, college: BarChart3,
  programs: Layers, newProgram: PlusCircle, users: Users, colleges: Building2, back: ArrowLeft,
  home: Home, verify: ShieldCheck, login: LogIn,
} satisfies Record<string, LucideIcon>;

export type NavItem = { href: string; label: string; icon: keyof typeof ICONS; badge?: string };
export type NavGroup = { title: string; items: NavItem[] };

/** Inside a <Link>: shows that the tap registered while the next page loads (slow networks). */
function LinkPending({ tab }: { tab?: boolean }) {
  const { pending } = useLinkStatus();
  if (!pending) return null;
  return tab ? (
    <>
      <span aria-hidden className="absolute inset-x-3 -top-px h-0.5 origin-left animate-[nav-progress_1.2s_ease-out_infinite] rounded-full bg-ink" />
      <span aria-hidden className="absolute inset-0 grid place-items-center rounded-full bg-card/70">
        <span className="size-3.5 animate-spin rounded-full border-2 border-ink border-t-transparent" />
      </span>
    </>
  ) : (
    <span aria-hidden className="ml-auto size-3.5 shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent opacity-70" />
  );
}

function isActive(path: string, href: string) {
  if (href === "/" || href === "/dashboard" || href === "/admin") return path === href;
  if (href === "/admin/programs") return path.startsWith(href) && !path.startsWith("/admin/programs/new");
  if (href === "/courses") return path === "/courses" || path.startsWith("/learn/");
  return path === href || path.startsWith(`${href}/`);
}

/** Lesson and quiz screens are "focus mode": the sidebar shrinks to an icon rail. */
const isFocus = (path: string) => path.startsWith("/learn/");
const isAdmin = (path: string) => path === "/admin" || path.startsWith("/admin/");
/** Inside a lesson or quiz the tab bar steps aside for the page's own bottom action bar. */
const isPlayer = (path: string) => /^\/learn\/[^/]+\/(lesson|quiz)\//.test(path);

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
                    <LinkPending />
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

/** Fixed bottom bar for phones; content pages add bottom padding for it (see layouts). */
function TabBarShell({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <nav aria-label="Main"
      className={cn("no-print fixed inset-x-0 bottom-0 z-40 border-t border-black/10 bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur", className)}>
      <ul className="mx-auto grid h-16 max-w-lg grid-cols-5 items-center px-1">{children}</ul>
    </nav>
  );
}

function TabItem({ t, active }: { t: Tab; active: boolean }) {
  const Icon = ICONS[t.icon];
  if (t.primary) {
    return (
      <li className="flex justify-center">
        <Link href={t.href} aria-label={t.label} className="-mt-6 flex flex-col items-center gap-1 text-[10px] font-semibold text-ink">
          <span className="relative grid size-13 place-items-center overflow-hidden rounded-2xl bg-lime text-ink shadow-[0_6px_16px_-4px_rgba(5,5,5,0.35)] ring-4 ring-paper transition active:scale-95">
            <Icon className="size-6" />
            <LinkPending tab />
          </span>
          {t.label}
        </Link>
      </li>
    );
  }
  return (
    <li>
      <Link href={t.href} aria-current={active ? "page" : undefined}
        className={cn("flex flex-col items-center gap-1 py-1.5 text-[10px] font-medium transition active:scale-95", active ? "text-ink" : "text-muted")}>
        <span className={cn("relative grid h-7 w-12 place-items-center rounded-full transition-colors", active && "bg-ink text-lime")}>
          <Icon className="size-[18px]" />
          <LinkPending tab />
        </span>
        {t.label}
      </Link>
    </li>
  );
}

/** Public pages on phones: same app-style bar, so the site feels like one app. */
export function SiteTabBar({ signedIn }: { signedIn: boolean }) {
  const path = usePathname();
  const tabs: Tab[] = [
    { href: "/", label: "Home", icon: "home" },
    { href: "/programs", label: "Programs", icon: "explore" },
    { href: "/play", label: "Live quiz", icon: "live", primary: true },
    { href: "/verify", label: "Verify", icon: "verify" },
    signedIn ? { href: "/dashboard", label: "My learning", icon: "dashboard" } : { href: "/login", label: "Sign in", icon: "login" },
  ];
  return <TabBarShell className="md:hidden">{tabs.map((t) => <TabItem key={t.href} t={t} active={isActive(path, t.href)} />)}</TabBarShell>;
}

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
      {!isPlayer(path) && (
        <TabBarShell className="lg:hidden">
          {tabs.map((t) => <TabItem key={t.href} t={t} active={isActive(path, t.href)} />)}
          <li>
            <button type="button" onClick={() => setOpen(true)} aria-label="More" aria-expanded={open}
              className={cn("flex w-full flex-col items-center gap-1 py-1.5 text-[10px] font-medium transition active:scale-95", open ? "text-ink" : "text-muted")}>
              <span className={cn("grid h-7 w-12 place-items-center rounded-full", open && "bg-ink text-lime")}><Menu className="size-[18px]" /></span>
              More
            </button>
          </li>
        </TabBarShell>
      )}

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
