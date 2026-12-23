"use client";
import { useEffect } from "react";
import { useOffline } from "next/offline";
import { WifiOff } from "lucide-react";

/** Registers the service worker (production only). */
export function RegisterSW() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {});
  }, []);
  return null;
}

/** Small banner while the connection is down. Next.js retries pending navigations and form submits automatically. */
export function OfflineBanner() {
  const offline = useOffline();
  if (!offline) return null;
  return (
    <div role="status" className="fixed inset-x-3 top-[calc(env(safe-area-inset-top)+0.75rem)] z-[60] mx-auto flex max-w-md animate-pop items-center gap-3 rounded-2xl bg-ink px-4 py-3 text-sm text-[#f5f4ef] shadow-[var(--shadow-lift)]">
      <WifiOff className="size-4 shrink-0 text-lime" />
      <span><b className="font-semibold">You’re offline.</b> We’ll carry on when the connection is back.</span>
    </div>
  );
}
