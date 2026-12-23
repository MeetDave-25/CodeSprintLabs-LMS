import Link from "next/link";
import type { Metadata } from "next";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage(props: PageProps<"/login">) {
  const { next } = await props.searchParams;
  return (
    <>
      <h1 className="text-2xl font-bold tracking-tight">Welcome back</h1>
      <p className="mt-1 text-ink-soft">Sign in to continue learning.</p>
      <LoginForm next={typeof next === "string" ? next : ""} />
      <p className="mt-6 text-sm text-ink-soft">
        New here? <Link href="/register" className="font-semibold text-brand">Create an account</Link>
      </p>
    </>
  );
}
