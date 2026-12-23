import Link from "next/link";
import type { Metadata } from "next";
import { RegisterForm } from "./register-form";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Create account" };

export default async function RegisterPage(props: PageProps<"/register">) {
  const { next } = await props.searchParams;
  const colleges = await db.college.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, city: true } });
  return (
    <>
      <h1 className="text-2xl font-bold tracking-tight">Create your account</h1>
      <p className="mt-1 text-ink-soft">For students and faculty joining CodeSprint Labs programs.</p>
      <RegisterForm next={typeof next === "string" ? next : ""} colleges={colleges} />
      <p className="mt-6 text-sm text-ink-soft">
        Already have an account? <Link href="/login" className="font-semibold text-brand">Sign in</Link>
      </p>
    </>
  );
}
