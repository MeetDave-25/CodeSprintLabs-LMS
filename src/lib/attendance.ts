import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { db } from "@/lib/db";
import { syncCompletion } from "@/lib/progress";

/**
 * Rotating QR check-in.
 * The projector shows a token that changes every WINDOW_MS. A token is accepted for VALID_WINDOWS
 * windows (about 2 minutes), long enough to scan and sign in, too short to be useful if forwarded.
 * Tokens are an HMAC of (session id, time window), so nothing needs storing.
 */
export const WINDOW_MS = 20_000;
const VALID_WINDOWS = 6;

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s) throw new Error("SESSION_SECRET is not set");
  return s;
}

function tokenFor(sessionId: string, window: number) {
  return createHmac("sha256", secret()).update(`attend:${sessionId}:${window}`).digest("base64url").slice(0, 14);
}

export function currentToken(sessionId: string, now = Date.now()) {
  const w = Math.floor(now / WINDOW_MS);
  return { token: tokenFor(sessionId, w), rotatesInMs: (w + 1) * WINDOW_MS - now };
}

export function verifyToken(sessionId: string, token: string, now = Date.now()) {
  if (!token || token.length !== 14) return false;
  const given = Buffer.from(token);
  const w = Math.floor(now / WINDOW_MS);
  for (let i = 0; i < VALID_WINDOWS; i++) {
    const expected = Buffer.from(tokenFor(sessionId, w - i));
    if (expected.length === given.length && timingSafeEqual(expected, given)) return true;
  }
  return false;
}

/** Records attendance (idempotent) and re-checks completion, since attendance can unlock a certificate. */
export async function recordAttendance(sessionId: string, userId: string, programId: string, method: "QR" | "MANUAL") {
  const created = await db.attendance
    .create({ data: { sessionId, userId, method } })
    .then(() => true)
    .catch((e: { code?: string }) => {
      if (e?.code === "P2002") return false; // already marked
      throw e;
    });
  await syncCompletion(userId, programId);
  return created;
}
