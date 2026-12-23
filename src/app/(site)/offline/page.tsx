import { WifiOff } from "lucide-react";

export const metadata = { title: "You’re offline" };

export default function OfflinePage() {
  return (
    <section className="container-x flex min-h-[60vh] flex-col items-center justify-center py-16 text-center">
      <span className="grid size-16 place-items-center rounded-2xl bg-ink text-lime"><WifiOff className="size-7" /></span>
      <h1 className="mt-6 text-3xl font-bold tracking-[-0.03em]">You’re offline</h1>
      <p className="mt-2 max-w-sm text-ink-soft">Check your Wi-Fi or mobile data. This page will work again as soon as you’re back online.</p>
      {/* a plain link forces a real reload, which is what we want here */}
      <a href="/dashboard" className="btn-primary mt-8">Try again</a>
    </section>
  );
}
