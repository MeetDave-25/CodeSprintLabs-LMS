import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-6 text-center">
      <p className="font-mono text-6xl font-bold text-brand">404</p>
      <h1 className="mt-4 text-2xl font-bold">Page not found</h1>
      <p className="mt-2 text-ink-soft">This page doesn&apos;t exist or you don&apos;t have access to it.</p>
      <Link href="/" className="btn-primary mt-6">Go home</Link>
    </div>
  );
}
