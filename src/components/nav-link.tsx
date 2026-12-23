"use client";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { cn } from "@/lib/utils";

function Inner({ href, children }: { href: string; children: React.ReactNode }) {
  const path = usePathname();
  const sp = useSearchParams();
  const [p, q] = href.split("?");
  const type = q ? new URLSearchParams(q).get("type") : null;
  const active = path === p && (type ? sp.get("type") === type : !sp.get("type"));
  return (
    <Link href={href} className={cn("flex items-center gap-1.5 rounded-full px-3 py-1.5 transition",
      active ? "bg-ink text-[#f5f4ef]" : "text-ink-soft hover:bg-black/5 hover:text-ink")}>
      {children}
    </Link>
  );
}

export function NavLink(props: { href: string; children: React.ReactNode }) {
  return (
    <Suspense fallback={<Link href={props.href} className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-ink-soft">{props.children}</Link>}>
      <Inner {...props} />
    </Suspense>
  );
}
