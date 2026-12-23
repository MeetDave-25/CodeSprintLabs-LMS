"use client";
import { useEffect, useSyncExternalStore } from "react";
import { WifiOff } from "lucide-react";

/** Registers the service worker (production only). */
export function RegisterSW() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {});
  }, []);
  return null;
}

function subscribe(cb: () => void) {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
}

/** Small banner while the device reports no connection. */
export function OfflineBanner() {
  const offline = useSyncExternalStore(subscribe, () => !navigator.onLine, () => false);
  if (!offline) return null;
  return (
    <div role="status" className="fixed inset-x-3 top-[calc(env(safe-area-inset-top)+0.75rem)] z-[60] mx-auto flex max-w-md animate-pop items-center gap-3 rounded-2xl bg-ink px-4 py-3 text-sm text-[#f5f4ef] shadow-[var(--shadow-lift)]">
      <WifiOff className="size-4 shrink-0 text-lime" />
      <span><b className="font-semibold">You’re offline.</b> Reconnect to keep going.</span>
    </div>
  );
}
