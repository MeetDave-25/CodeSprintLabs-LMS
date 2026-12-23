import { Suspense, cache } from "react";
import Link from "next/link";
import { Flame, LogOut, Radio, Search } from "lucide-react";
import { getUser, isStaff, requireUser, type CurrentUser } from "@/lib/auth";
import { logout } from "@/app/actions/auth";
import { userEngagement } from "@/lib/engagement";
import { db } from "@/lib/db";
import { Avatar } from "@/components/visuals";
import { LogoMark } from "@/components/logo";
import { ROLE_LABEL, cn } from "@/lib/utils";
import { AppSidebar, MobileNav, type NavGroup } from "@/components/app-shell/app-nav";
import { FormButton } from "@/components/submit-button";

/** Logged-in learning app: sidebar + top bar, no marketing header/footer. */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-screen flex-1 bg-paper">
      <Suspense fallback={<SidebarSkeleton />}>
        <Sidebar />
      </Suspense>
      <div className="flex min-w-0 flex-1 flex-col">
        <Suspense fallback={<TopbarSkeleton />}>
          <Topbar />
        </Suspense>
        <main className="flex-1 pb-[calc(5rem+env(safe-area-inset-bottom))] lg:pb-0">{children}</main>
      </div>
    </div>
  );
}

const engagementFor = userEngagement; // already cached per request

/** Sidebar and top bar both need these: cache() runs the queries once per request. */
const navGroups = cache(async (user: CurrentUser): Promise<NavGroup[]> => {
  const [enrolled, certs] = await Promise.all([
    db.enrollment.count({ where: { userId: user.id, status: { in: ["ACTIVE", "COMPLETED"] } } }),
    db.certificate.count({ where: { userId: user.id } }),
  ]);
  const groups: NavGroup[] = [
    {
      title: "Learn",
      items: [
        { href: "/dashboard", label: "Dashboard", icon: "dashboard" },
        { href: "/courses", label: "My courses", icon: "courses", badge: enrolled ? String(enrolled) : undefined },
        { href: "/programs", label: "Explore programs", icon: "explore" },
      ],
    },
    {
      title: "Activity",
      items: [
        { href: "/play", label: "Join live quiz", icon: "live" },
        { href: "/leaderboard", label: "Leaderboard", icon: "leaderboard" },
        { href: "/certificates", label: "Certificates", icon: "certificates", badge: certs ? String(certs) : undefined },
      ],
    },
  ];
  const manage = [
    ...(user.role === "COORDINATOR" || user.role === "ADMIN" ? [{ href: "/college", label: "College report", icon: "college" as const }] : []),
    ...(isStaff(user.role) ? [{ href: "/admin", label: "Admin panel", icon: "admin" as const }] : []),
  ];
  if (manage.length) groups.push({ title: "Manage", items: manage });
  return groups;
});

const adminNavGroups = cache(async (user: CurrentUser): Promise<NavGroup[] | undefined> => {
  if (!isStaff(user.role)) return undefined;
  const pending = await db.enrollment.count({
    where: { status: "PENDING", program: user.role === "ADMIN" ? {} : { instructorId: user.id } },
  });
  const groups: NavGroup[] = [
    {
      title: "Admin",
      items: [
        { href: "/admin", label: "Overview", icon: "dashboard" },
        { href: "/admin/programs", label: "Programs", icon: "programs", badge: pending ? `${pending} new` : undefined },
        { href: "/admin/programs/new", label: "New program", icon: "newProgram" },
      ],
    },
  ];
  if (user.role === "ADMIN") {
    groups.push({
      title: "People",
      items: [
        { href: "/admin/users", label: "Users", icon: "users" },
        { href: "/admin/colleges", label: "Colleges", icon: "colleges" },
        { href: "/college", label: "College reports", icon: "college" },
      ],
    });
  }
  groups.push({ title: "Switch", items: [{ href: "/dashboard", label: "Back to learning", icon: "back" }] });
  return groups;
});

async function Sidebar() {
  const user = await requireUser();
  const [groups, adminGroups, e] = await Promise.all([navGroups(user), adminNavGroups(user), engagementFor(user.id)]);
  return <AppSidebar groups={groups} adminGroups={adminGroups} footer={<UserCard user={user} e={e} />} footerRail={<UserCardRail user={user} />} />;
}

type Eng = Awaited<ReturnType<typeof userEngagement>>;

function UserCard({ user, e }: { user: CurrentUser; e: Eng }) {
  return (
    <div className="rounded-2xl bg-paper p-3">
      <div className="flex items-center gap-3">
        <Avatar name={user.name} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{user.name}</p>
          <p className="truncate text-xs text-muted">{ROLE_LABEL[user.role]}</p>
        </div>
        <form action={logout}>
          <FormButton className="grid size-8 place-items-center rounded-lg text-muted transition hover:bg-bad-soft hover:text-bad" title="Sign out" aria-label="Sign out">
            <LogOut className="size-4" />
          </FormButton>
        </form>
      </div>
      <Link href="/leaderboard" className="mt-3 block">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold">Level {e.level}</span>
          <span className="font-mono text-muted tabular-nums">{e.into}/{e.next} XP</span>
        </div>
        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-black/10">
          <div className="h-full rounded-full bg-lime" style={{ width: `${Math.round((e.into / e.next) * 100)}%` }} />
        </div>
      </Link>
    </div>
  );
}

function UserCardRail({ user }: { user: CurrentUser }) {
  return (
    <div className="flex flex-col items-center gap-2">
      <span title={user.name}><Avatar name={user.name} size="sm" /></span>
      <form action={logout}>
        <FormButton className="grid size-9 place-items-center rounded-lg text-muted hover:bg-bad-soft hover:text-bad" title="Sign out" aria-label="Sign out">
          <LogOut className="size-4" />
        </FormButton>
      </form>
    </div>
  );
}

async function Topbar() {
  const user = await getUser();
  if (!user) return <TopbarSkeleton />; // getUser() is cached, so this is the same object the sidebar got
  const [groups, adminGroups, e] = await Promise.all([navGroups(user), adminNavGroups(user), engagementFor(user.id)]);
  const streak = e.streak.current;
  return (
    <>
    {/* outside the header: its backdrop-blur would pin a fixed child to the header instead of the screen */}
    <MobileNav groups={groups} adminGroups={adminGroups} footer={<UserCard user={user} e={e} />} />
    <header className="no-print sticky top-0 z-30 border-b border-black/10 bg-paper/90 pt-[env(safe-area-inset-top)] backdrop-blur">
      <div className="flex h-14 items-center gap-3 px-4 sm:h-16 sm:px-6 lg:px-8">
        <Link href="/dashboard" className="flex items-center gap-2 lg:hidden" aria-label="Dashboard">
          <LogoMark /><span className="text-[15px] font-bold tracking-[-0.02em] max-[360px]:hidden">CodeSprint</span>
        </Link>

        <form action="/programs" className="hidden max-w-md flex-1 md:block" role="search">
          <label className="flex items-center gap-2 rounded-full border border-black/10 bg-card px-4 transition focus-within:border-ink focus-within:ring-4 focus-within:ring-lime/50">
            <Search className="size-4 shrink-0 text-muted" />
            <input name="q" placeholder="Search workshops, FDPs and courses…" aria-label="Search programs"
              className="w-full bg-transparent py-2.5 text-sm outline-none placeholder:text-muted" />
          </label>
        </form>

        <div className="ml-auto flex items-center gap-2">
          <Link href="/leaderboard" title={e.streak.activeToday ? "You've learned today" : "Learn today to keep your streak"}
            className={cn("flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-semibold tabular-nums transition",
              streak > 0 ? "border-ink bg-ink text-[#f5f4ef]" : "border-black/10 bg-card text-muted hover:text-ink")}>
            <Flame className={cn("size-4", streak > 0 ? "text-lime" : "")} />{streak}
            <span className="sr-only">day streak</span>
          </Link>
          <Link href="/play" className="btn-accent btn-sm hidden sm:inline-flex"><Radio className="size-3.5" />Join live quiz</Link>
          <span className="lg:hidden"><Avatar name={user.name} size="sm" /></span>
        </div>
      </div>
    </header>
    </>
  );
}

function SidebarSkeleton() {
  return (
    <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-black/10 bg-card lg:flex">
      <div className="flex h-16 items-center gap-2.5 border-b border-black/10 px-5"><LogoMark /><span className="h-4 w-28 rounded bg-paper-2" /></div>
      <div className="space-y-2 p-4">{Array.from({ length: 6 }, (_, i) => <div key={i} className="h-9 animate-pulse rounded-xl bg-paper" />)}</div>
    </aside>
  );
}

function TopbarSkeleton() {
  return <div className="h-16 border-b border-black/10 bg-paper/90" />;
}
