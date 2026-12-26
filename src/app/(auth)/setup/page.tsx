import Link from "next/link";
import type { Metadata } from "next";
import { db } from "@/lib/db";
import { readSetupToken } from "@/lib/bridge";
import { SetupForm } from "./setup-form";

export const metadata: Metadata = { title: "Set your password", robots: { index: false }, referrer: "no-referrer" };

export default async function SetupPage(props: PageProps<"/setup">) {
  const { token } = await props.searchParams;
  const link = typeof token === "string" ? await readSetupToken(token) : null;
  const user = link ? await db.user.findUnique({ where: { id: link.userId }, select: { name: true, email: true, passwordHash: true } }) : null;

  if (!link || !user || !link.matches(user.passwordHash)) {
    return (
      <>
        <h1 className="text-2xl font-bold tracking-tight">This link doesn&apos;t work any more</h1>
        <p className="mt-2 text-ink-soft">
          Links work once and expire after 14 days. If you already set your password, just sign in. Otherwise ask the
          CodeSprint Labs team for a new link.
        </p>
        <Link href="/login" className="btn-primary btn-lg mt-6 w-full">Sign in</Link>
      </>
    );
  }
  return (
    <>
      <h1 className="text-2xl font-bold tracking-tight">Welcome, {user.name.split(" ")[0]}</h1>
      <p className="mt-1 text-ink-soft">You&apos;re in. Set a password to open your program.</p>
      <SetupForm token={token as string} email={user.email} />
    </>
  );
}
