"use client";
import { useCallback, useEffect, useState } from "react";
import QRCode from "qrcode";

/** Polls a JSON endpoint every `ms`, pausing while the tab is hidden. */
export function usePoll<T>(url: string, ms: number) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let alive = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const run = async () => {
      if (document.visibilityState === "visible") {
        try {
          const res = await fetch(url, { cache: "no-store" });
          const json = await res.json();
          if (!alive) return;
          if (res.ok) { setData(json as T); setError(null); } else setError(json.error ?? `HTTP ${res.status}`);
        } catch {
          if (alive) setError("offline");
        }
      }
      if (alive) timer = setTimeout(run, ms);
    };
    run();
    return () => { alive = false; clearTimeout(timer); };
  }, [url, ms, tick]);

  const refresh = useCallback(() => setTick((t) => t + 1), []);
  return { data, error, refresh };
}

/** Smooth local countdown from the server's msLeft; `key` resets it per question. */
export function useCountdown(msLeft: number, key: string) {
  const [left, setLeft] = useState(msLeft);
  const [seen, setSeen] = useState({ msLeft, key });
  if (seen.msLeft !== msLeft || seen.key !== key) {
    setSeen({ msLeft, key });
    setLeft(msLeft);
  }
  useEffect(() => {
    if (msLeft <= 0) return;
    const start = performance.now();
    const id = setInterval(() => setLeft(Math.max(0, msLeft - (performance.now() - start))), 200);
    return () => clearInterval(id);
  }, [msLeft, key]);
  return left;
}

/** Renders a QR code as inline SVG (ink on card, matches the brand). */
export function QR({ value, className }: { value: string; className?: string }) {
  const [svg, setSvg] = useState("");
  useEffect(() => {
    let alive = true;
    QRCode.toString(value, { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark: "#050505", light: "#fffdf7" } })
      .then((s) => { if (alive) setSvg(s); })
      .catch(() => {});
    return () => { alive = false; };
  }, [value]);
  return <div className={className} aria-label="QR code" role="img" dangerouslySetInnerHTML={{ __html: svg }} />;
}

/** Current page origin (client only; empty during SSR). */
export function useOrigin() {
  const [origin, setOrigin] = useState("");
  useEffect(() => {
    const id = requestAnimationFrame(() => setOrigin(window.location.origin));
    return () => cancelAnimationFrame(id);
  }, []);
  return origin;
}

/** Answer tiles: distinct colour + letter so they read from the back of a hall. */
export const OPTION_STYLES = [
  "bg-lime text-ink",
  "bg-ink text-lime",
  "bg-cyan text-ink",
  "bg-[#f5f4ef] text-ink ring-2 ring-ink",
  "bg-[#ffb4a2] text-ink",
  "bg-[#ffd166] text-ink",
];
export const letter = (i: number) => String.fromCharCode(65 + i);
