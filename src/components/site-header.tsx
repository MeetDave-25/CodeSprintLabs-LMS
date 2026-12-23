import Link from "next/link";
import { Award, BarChart3, BookOpen, GraduationCap, LayoutDashboard, LogOut, Menu, Presentation, Radio, ShieldCheck, Settings2 } from "lucide-react";
import { getUser, isStaff } from "@/lib/auth";
import { logout } from "@/app/actions/auth";
import { Logo } from "@/components/logo";
import { Avatar } from "@/components/visuals";
import { ROLE_LABEL } from "@/lib/utils";
import { NavLink } from "./nav-link";

const NAV = [
  { href: "/programs", label: "All programs", icon: BookOpen },
  { href: "/programs?type=WORKSHOP", label: "Workshops", icon: Presentation },
  { href: "/programs?type=FDP", label: "FDPs", icon: GraduationCap },
  { href: "/verify", label: "Verify", icon: ShieldCheck },
];

export async function SiteHeader() {
  const user = await getUser();
  return (
    <header className="no-print sticky top-0 z-40 border-b border-black/10 bg-[#f4f2eb]/95 backdrop-blur">
      <div className="container-x flex h-16 items-center gap-6">
        <Logo />
        <nav className="hidden items-center gap-1 text-sm font-medium md:flex">
          {NAV.map((n) => (
            <NavLink key={n.href} href={n.href}>
              <n.icon className="size-4" />{n.label}
            </NavLink>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2 whitespace-nowrap">
          {user ? (
            <>
              {isStaff(user.role) && (
                <Link href="/admin" className="btn-ghost btn-sm hidden sm:inline-flex"><Settings2 className="size-3.5" />Admin</Link>
              )}
              {user.role === "COORDINATOR" && (
                <Link href="/college" className="btn-ghost btn-sm hidden sm:inline-flex"><BarChart3 className="size-3.5" />College report</Link>
              )}
              <Link href="/dashboard" className="btn-accent btn-sm"><LayoutDashboard className="size-3.5" />My learning</Link>
              <details className="group relative">
                <summary className="flex cursor-pointer list-none items-center gap-2 rounded-full p-0.5 hover:bg-black/5 [&::-webkit-details-marker]:hidden">
                  <Avatar name={user.name} />
                </summary>
                <div className="absolute right-0 mt-2 w-60 overflow-hidden rounded-2xl border border-black/10 bg-card shadow-[var(--shadow-lift)]">
                  <div className="flex items-center gap-3 border-b border-line bg-paper p-4">
                    <Avatar name={user.name} />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{user.name}</p>
                      <p className="truncate text-xs text-muted">{ROLE_LABEL[user.role]}{user.institution && ` · ${user.institution}`}</p>
                    </div>
                  </div>
                  <div className="p-1.5 text-sm">
                    <Link href="/dashboard" className="flex items-center gap-2.5 rounded-lg px-3 py-2 hover:bg-paper"><LayoutDashboard className="size-4 text-muted" />Dashboard</Link>
                    <Link href="/dashboard#certificates" className="flex items-center gap-2.5 rounded-lg px-3 py-2 hover:bg-paper"><Award className="size-4 text-muted" />Certificates</Link>
                    {isStaff(user.role) && <Link href="/admin" className="flex items-center gap-2.5 rounded-lg px-3 py-2 hover:bg-paper"><Settings2 className="size-4 text-muted" />Admin panel</Link>}
                    {(user.role === "COORDINATOR" || user.role === "ADMIN") && <Link href="/college" className="flex items-center gap-2.5 rounded-lg px-3 py-2 hover:bg-paper"><BarChart3 className="size-4 text-muted" />College report</Link>}
                    <Link href="/play" className="flex items-center gap-2.5 rounded-lg px-3 py-2 hover:bg-paper"><Radio className="size-4 text-muted" />Join live quiz</Link>
                    <form action={logout}>
                      <button className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-bad hover:bg-bad-soft"><LogOut className="size-4" />Sign out</button>
                    </form>
                  </div>
                </div>
              </details>
            </>
          ) : (
            <>
              <Link href="/login" className="px-3 text-sm font-medium text-ink hover:underline">Sign in</Link>
              <Link href="/register" className="btn-accent btn-sm">Get started</Link>
            </>
          )}
          <details className="relative md:hidden">
            <summary className="grid size-9 cursor-pointer list-none place-items-center rounded-lg border border-black/15 bg-card [&::-webkit-details-marker]:hidden" aria-label="Menu">
              <Menu className="size-4" />
            </summary>
            <nav className="absolute right-0 mt-2 w-56 rounded-2xl border border-black/10 bg-card p-1.5 text-sm shadow-[var(--shadow-lift)]">
              {NAV.map((n) => (
                <Link key={n.href} href={n.href} className="flex items-center gap-2.5 rounded-lg px-3 py-2 hover:bg-paper">
                  <n.icon className="size-4 text-muted" />{n.label}
                </Link>
              ))}
            </nav>
          </details>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="no-print mt-auto bg-[#f4f2eb] px-3 pb-3 sm:px-4 sm:pb-4">
      <div className="surface-dark overflow-hidden rounded-[28px]">
      <div className="container-x grid gap-8 py-10 sm:grid-cols-[1.5fr_1fr_1fr]">
        <div>
          <Logo light />
          <p className="mt-4 max-w-sm text-sm text-[#f5f4ef]/55">
            The learning hub for CodeSprint Labs workshops, faculty development programs and courses.
          </p>
        </div>
        <div className="text-sm">
          <p className="mb-3 font-mono text-[11px] tracking-[0.16em] text-[#f5f4ef]/40 uppercase">Learn</p>
          <ul className="space-y-2 text-[#f5f4ef]/75">
            <li><Link href="/programs?type=WORKSHOP" className="hover:text-lime">Workshops</Link></li>
            <li><Link href="/programs?type=FDP" className="hover:text-lime">Faculty Development Programs</Link></li>
            <li><Link href="/programs?type=COURSE" className="hover:text-lime">Courses</Link></li>
          </ul>
        </div>
        <div className="text-sm">
          <p className="mb-3 font-mono text-[11px] tracking-[0.16em] text-[#f5f4ef]/40 uppercase">Company</p>
          <ul className="space-y-2 text-[#f5f4ef]/75">
            <li><a href="https://codesprintlabs.com" className="hover:text-lime">Main website ↗</a></li>
            <li><Link href="/verify" className="hover:text-lime">Verify a certificate</Link></li>
            <li><a href="mailto:contact@codesprintlabs.com" className="hover:text-lime">contact@codesprintlabs.com</a></li>
          </ul>
        </div>
      </div>
        <div className="container-x pb-6">
          <p className="text-[clamp(3rem,12vw,9rem)] leading-[1.1] font-bold tracking-[-0.05em] text-[#f5f4ef]">
            CodeSprint<span className="text-lime">Labs</span>
          </p>
        </div>
        <div className="border-t border-white/10">
          <p className="container-x flex justify-between py-4 font-mono text-[11px] tracking-wider text-[#f5f4ef]/40 uppercase">
            <span>© <Year /> CodeSprint Labs</span><span>Ahmedabad, India</span>
          </p>
        </div>
      </div>
    </footer>
  );
}

async function Year() {
  "use cache";
  return <>{new Date().getFullYear()}</>;
}
