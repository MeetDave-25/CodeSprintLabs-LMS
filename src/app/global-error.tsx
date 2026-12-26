"use client";
import "./globals.css";
import { ErrorScreen } from "@/components/error-screen";

/** Replaces the root layout when the layout itself fails, so it needs its own html and body. */
export default function GlobalError(props: { error: unknown; retry: () => void }) {
  return (
    <html lang="en">
      <body><title>This page didn’t load</title><ErrorScreen {...props} /></body>
    </html>
  );
}
